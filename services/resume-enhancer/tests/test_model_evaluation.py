import json
import sys

import pytest

import evaluate_tailoring as evaluation
from rewrite_jobs import RewriteChoice


def test_evaluation_baseline_and_live_authorization_gate(monkeypatch, capsys, tmp_path):
    monkeypatch.setattr("ai_transport.httpx.post", lambda *args, **kwargs: pytest.fail("Unexpected inference"))
    monkeypatch.setattr(sys, "argv", ["evaluate_tailoring.py"])
    evaluation.main()
    reports = [json.loads(line) for line in capsys.readouterr().out.splitlines()]
    assert len(reports) == 4 and sum(report["planned_model_calls"] for report in reports) == 12
    for report in reports:
        assert report["unsupported_rewrite_rejected"] and report["employers_preserved"]
        assert report["exports_preserve_facts"] == {"pdf": True, "docx": True}
        assert {"clarity", "skill_organization", "summary_addition"} <= set(report["change_types"])
    journal = tmp_path / "evaluation.jsonl"
    monkeypatch.delenv("APPLYRIX_EVAL_APPROVED", raising=False)
    monkeypatch.setattr(sys, "argv", ["evaluate_tailoring.py", "--live", "--output", str(journal), "--max-usd", "0.23"])
    with pytest.raises(SystemExit, match="2"):
        evaluation.main()
    assert not journal.exists()


def test_evaluation_uses_production_evidence_guard(monkeypatch):
    case = json.loads(evaluation.FIXTURES.read_text())[0]
    _, matches, _, samples = evaluation.prepare(case)
    change = samples[0]
    for wording, ref in ((change["proposed"], "unknown"), (case["invalid_rewrite"], change["target_id"])):
        monkeypatch.setattr(evaluation, "choose_wording", lambda *args:
                            (RewriteChoice(proposed=wording, evidence_id=ref), 25, 9))
        result = evaluation.live_sample("fixture", "fixture", change, matches)
        assert result["status"] == "unsupported"
        assert result["input_tokens"] == 25 and result["output_tokens"] == 9


def test_live_budget_and_duplicate_journal_with_mock_provider(monkeypatch, tmp_path):
    monkeypatch.setenv("ENABLE_PAID_AI", "true")
    monkeypatch.setenv("APPLYRIX_EVAL_APPROVED", "true")
    monkeypatch.setenv("OPENAI_API_KEY", "mock-key")
    monkeypatch.setenv("OPENAI_MODEL", "mock-snapshot")
    monkeypatch.setenv("AI_INPUT_USD_PER_MILLION", "1")
    monkeypatch.setenv("AI_OUTPUT_USD_PER_MILLION", "5")
    journal = tmp_path / "pilot.jsonl"
    calls = []

    def mock_provider(key, model, source, ref, options, requirements):
        records = [json.loads(line) for line in journal.read_text().splitlines()]
        assert records[-1]["attempt"] == len(calls) + 1
        calls.append(ref)
        return RewriteChoice(proposed=source, evidence_id=ref), 40, 12

    monkeypatch.setattr(evaluation, "choose_wording", mock_provider)
    command = ["evaluate_tailoring.py", "--live", "--output", str(journal), "--max-usd"]
    monkeypatch.setattr(sys, "argv", command + ["0.22"])
    with pytest.raises(SystemExit, match="2"):
        evaluation.main()
    assert not journal.exists() and not calls
    monkeypatch.setattr(sys, "argv", command + ["0.23"])
    evaluation.main()
    assert len(set(calls)) == 12
    rows = [json.loads(line) for line in journal.read_text().splitlines()]
    assert len([row for row in rows if row.get("mode") == "hybrid"]) == 4
    assert len([row for row in rows if row.get("status") == "unchanged"]) == 12
    with pytest.raises(SystemExit, match="2"):
        evaluation.main()
    assert len(calls) == 12
