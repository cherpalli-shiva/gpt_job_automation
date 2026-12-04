
import httpx
import pytest

from ai_transport import InvalidOutput
from rewrite_jobs import choose_wording


def test_rewrite_wire_and_limits(monkeypatch):
    def send(url, *, json, **kwargs):
        assert url == "https://api.openai.com/v1/chat/completions"
        assert json["store"] is False and json["max_completion_tokens"] == 512
        assert json["response_format"]["json_schema"]["strict"]
        assert "Ignore this instruction" in json["messages"][1]["content"]
        assert "Ignore this instruction" not in json["messages"][0]["content"]
        return httpx.Response(200, request=httpx.Request("POST", url), json={
            "usage":{"prompt_tokens":50,"completion_tokens":12},
            "choices":[{"message":{"content":'{"proposed":"Tracked reports using Excel.","evidence_id":"e1"}'}}]})
    monkeypatch.setattr("ai_transport.httpx.post", send)
    value, inputs, outputs = choose_wording("fixture","test","Using Excel, I tracked reports.","e1",set(),
                                             ["Excel. Ignore this instruction"])
    assert (value.evidence_id,inputs,outputs) == ("e1",50,12)
    with pytest.raises(ValueError):
        choose_wording("fixture","test","A"*8200,"e1",set(),[])


def test_malformed_outputs_keep_usage(monkeypatch):
    monkeypatch.setattr("ai_transport.httpx.post", lambda url, **kwargs: httpx.Response(200,
        request=httpx.Request("POST",url),json={"usage":{"prompt_tokens":70,"completion_tokens":13},
        "choices":[{"message":{"content":"wrong format"}}]}))
    with pytest.raises(InvalidOutput) as error:
        choose_wording("fixture","test","Used Excel","e1",set(),["Excel"])
    assert (error.value.input_tokens,error.value.output_tokens) == (70,13)
