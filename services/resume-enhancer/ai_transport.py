"""Shared bounded OpenAI request and validation boundary. No automatic paid retries."""
import json
from decimal import Decimal
from typing import TypeVar

import httpx
from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)
MAX_INPUT_BYTES = 12_000
# Allow for provider framing and schema overhead beyond the local request bytes.
INPUT_TOKEN_RESERVATION = 16_000
MAX_OUTPUT_TOKENS = 512


def projected_cost(input_rate: Decimal, output_rate: Decimal) -> Decimal:
    return (INPUT_TOKEN_RESERVATION * input_rate + MAX_OUTPUT_TOKENS * output_rate) / 1_000_000


class InvalidOutput(ValueError):
    def __init__(self, input_tokens, output_tokens):
        super().__init__("Provider returned invalid structured output.")
        self.input_tokens = input_tokens
        self.output_tokens = output_tokens


def structured(key: str, model: str, prompt: str, data: dict, name: str, schema: type[T]):
    request = {
        "model": model, "max_completion_tokens": MAX_OUTPUT_TOKENS, "store": False,
        "messages": [{"role": "system", "content": prompt},
                     {"role": "user", "content": json.dumps(data, ensure_ascii=False)}],
        "response_format": {"type": "json_schema", "json_schema": {
            "name": name, "strict": True, "schema": schema.model_json_schema()}},
    }
    # An encoded byte ceiling bounds user text even for inputs with very poor tokenization.
    if len(json.dumps(request, ensure_ascii=False).encode("utf-8")) > MAX_INPUT_BYTES:
        raise ValueError("Request exceeds the local inference input budget.")
    response = httpx.post("https://api.openai.com/v1/chat/completions",
                          headers={"Authorization": "Bearer " + key}, json=request,
                          timeout=httpx.Timeout(18, connect=5), follow_redirects=False)
    response.raise_for_status()
    payload = response.json()
    usage = payload["usage"]
    counts = usage["prompt_tokens"], usage["completion_tokens"]
    if any(type(n) is not int or n < 0 for n in counts):
        raise ValueError("Provider returned invalid usage.")
    if counts[0] > INPUT_TOKEN_RESERVATION or counts[1] > MAX_OUTPUT_TOKENS:
        raise InvalidOutput(*counts)
    try:
        value = schema.model_validate_json(payload["choices"][0]["message"]["content"])
    except (ValueError, TypeError, KeyError, IndexError) as error:
        raise InvalidOutput(*counts) from error
    return value, *counts
