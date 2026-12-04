"""Regenerate the checked-in FastAPI contract without connecting to a database."""
import json
from pathlib import Path
from main import app

DESTINATION = Path(__file__).resolve().parents[2] / "docs/api/openapi.json"

if __name__ == "__main__":
    DESTINATION.write_text(json.dumps(app.openapi(), indent=2, sort_keys=True) + "\n")
