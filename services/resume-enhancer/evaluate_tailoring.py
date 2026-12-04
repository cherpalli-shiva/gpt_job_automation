"""Evaluate the existing pipeline against checked-in synthetic cases."""
import argparse
import json
import os
from decimal import Decimal, InvalidOperation
from pathlib import Path

import httpx

from ai_transport import InvalidOutput, projected_cost
from documents import export_document, parse_document
from profile_review import EXPERIENCE
from rewrite_jobs import choose_wording, relevant_requirements, validate_rewrite, RewriteChoice
from scoring import build_report, employer_analysis
from tailoring import SUMMARY_HEADINGS, evidence_for, extract_requirements, match_requirements, propose, wording_options

FIXTURES = Path(__file__).parent / "tests/fixtures/model_evaluation.json"
MAX_EVAL_CALLS = 12
MAX_EVAL_USD = Decimal("0.23")


def prepare(case):
    sections = case["sections"]
    profile = {"sections": sections, "evidence": evidence_for(sections, case["id"], 1)}
    matches = match_requirements(extract_requirements(case["jd"]), profile["evidence"])
    changes = propose(case["id"], profile, matches, "targeted")
    samples = []
    for headings, count in ((SUMMARY_HEADINGS, 1), (EXPERIENCE, 2)):
        samples.extend([change for change in changes if change["change_type"] == "clarity"
                        and change["section"].casefold() in headings][:count])
    return profile, matches, changes, samples


def document_checks(case, profile, matches, changes):
    workflow = {"matches": matches, "suggestions": [{**change, "decision": "accepted"} for change in changes]}
    report = build_report({"id": case["id"], "revision": 1, "workflow": workflow}, profile)
    sections = report["sections"]["final"]
    # Compare text through the actual importers, independently of PDF padding or wrapping.
    exports = {}
    for kind in ("pdf", "docx"):
        plain = " ".join(parse_document(export_document(sections, kind))[1].split())
        exports[kind] = all(value in plain for value in case["preserve"])
    return {
        "alignment": {state: report[state]["total"] for state in ("original", "proposed", "final")},
        "matched_skills": report["matched_skills"],
        "missing_skills": report["missing_skills"],
        "employers_preserved": [row["employer"] for row in report["employers"]] == case["employers"],
        "exports_preserve_facts": exports,
    }


def baseline(case, profile, matches, changes, samples):
    try:
        first = samples[0]
        validate_rewrite(
            RewriteChoice(proposed=case["invalid_rewrite"], evidence_id=first["target_id"]),
            first["target_id"], wording_options(first["original"]),
        )
    except ValueError:
        invalid_rejected = True
    else:
        invalid_rejected = False
    return {
        "case": case["id"], "mode": "rules", "planned_model_calls": len(samples),
        "unsupported_rewrite_rejected": invalid_rejected,
        "change_types": sorted({change["change_type"] for change in changes}),
        "sampled_employers": [row["employer"] for row in employer_analysis(profile["evidence"], matches)
                              if any(sample["target_id"] in row["evidence_ids"] for sample in samples)],
        **document_checks(case, profile, matches, changes),
    }


def live_sample(key, model, change, matches):
    source, evidence_id = change["original"], change["target_id"]
    options = wording_options(source)
    result = {
        "section": change["section"], "original": source, "evidence_id": evidence_id,
        "rules_proposal": change["proposed"], "requirements": relevant_requirements(change, matches),
    }
    try:
        choice, inputs, outputs = choose_wording(key, model, source, evidence_id, options, result["requirements"])
    except InvalidOutput as error:
        return {**result, "status": "invalid_output", "input_tokens": error.input_tokens, "output_tokens": error.output_tokens}
    except (ValueError, httpx.HTTPError, KeyError, TypeError) as error:
        return {**result, "status": "provider_error", "error_type": type(error).__name__}
    result.update(candidate=choice.proposed, input_tokens=inputs, output_tokens=outputs)
    try:
        validate_rewrite(choice, evidence_id, options)
    except ValueError:
        return {**result, "status": "unsupported"}
    return {**result, "status": "unchanged" if source == choice.proposed else "verified"}


def emit(journal, event):
    print(json.dumps(event, ensure_ascii=False), file=journal, flush=True)
    if journal is not None:
        os.fsync(journal.fileno())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="Requires separate approval and model credentials.")
    parser.add_argument("--output", type=Path, help="New, private JSONL journal for a live run.")
    parser.add_argument("--max-usd", type=Decimal, help="Approved maximum for this live run.")
    args = parser.parse_args()
    suite = [(case, *prepare(case)) for case in json.loads(FIXTURES.read_text())]
    if not args.live:
        for inputs in suite:
            emit(None, baseline(*inputs))
        return

    key, model = os.getenv("OPENAI_API_KEY"), os.getenv("OPENAI_MODEL")
    if os.getenv("ENABLE_PAID_AI") != "true" or os.getenv("APPLYRIX_EVAL_APPROVED") != "true" or not key or not model:
        parser.error("Live inference requires explicit approval and a separately configured model.")
    try:
        rates = tuple(Decimal(os.environ[var]) for var in ("AI_INPUT_USD_PER_MILLION", "AI_OUTPUT_USD_PER_MILLION"))
    except (KeyError, InvalidOperation):
        parser.error("Supply verified input and output model rates.")
    if any(not rate.is_finite() or rate <= 0 for rate in rates):
        parser.error("Both model rates must be finite and positive.")
    if (not args.output or args.max_usd is None or not args.max_usd.is_finite()
            or not 0 < args.max_usd <= MAX_EVAL_USD):
        parser.error("Provide a new journal path and an approved USD cap up to " + str(MAX_EVAL_USD))
    calls = sum(len(samples) for _, _, _, _, samples in suite)
    reservation = projected_cost(*rates)
    if calls == 0 or calls > MAX_EVAL_CALLS or calls * reservation > args.max_usd:
        parser.error("The planned calls exceed the live evaluation budget.")
    try:
        descriptor = os.open(args.output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        parser.error("The evaluation journal already exists. Review it before authorizing another run.")
    with os.fdopen(descriptor, "w") as journal:
        emit(journal, {"model": model, "max_calls": calls, "reserved_usd": str(calls * reservation),
                       "input_usd_per_million": str(rates[0]), "output_usd_per_million": str(rates[1])})
        spent = Decimal(0)
        remaining = calls
        for case, profile, matches, changes, samples in suite:
            emit(journal, baseline(case, profile, matches, changes, samples))
            replacements = {}
            for change in samples:
                if spent + reservation > args.max_usd:
                    emit(journal, {"stopped": "Live budget reached"})
                    return
                remaining -= 1
                emit(journal, {"case": case["id"], "attempt": calls - remaining,
                               "evidence_id": change["target_id"]})
                result = live_sample(key, model, change, matches)
                if "input_tokens" in result:
                    cost = (result["input_tokens"] * rates[0] + result["output_tokens"] * rates[1]) / 1_000_000
                    spent += max(cost, reservation)
                    result["estimated_usd"] = str(cost)
                else:
                    spent += reservation
                emit(journal, {"case": case["id"], **result})
                if result["status"] in {"verified", "unchanged"}:
                    replacements[change["id"]] = result["candidate"]
            evaluated = [{**change, "proposed": replacements.get(change["id"], change["proposed"])} for change in changes]
            emit(journal, {"case": case["id"], "mode": "hybrid", **document_checks(case, profile, matches, evaluated)})


if __name__ == "__main__":
    main()
