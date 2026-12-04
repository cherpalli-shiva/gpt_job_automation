"""Refresh the synthetic public demo from a checkout of the Resume Enhancer service."""

import argparse
from io import BytesIO
import json
from pathlib import Path
import sys
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("service_dir", type=Path, help="directory containing scoring.py and documents.py")
args = parser.parse_args()
sys.path.insert(0, str(args.service_dir.resolve()))

from reportlab import rl_config

from documents import export_document
from scoring import METHOD, direct_phrases, score_document
from tailoring import evidence_for, extract_requirements, terms

web = Path(__file__).resolve().parents[1]
sample = json.loads((web / "lib/resume-demo.json").read_text())


def section(heading, text):
    return {"heading": heading, "text": text}


def resume(confirmed=False, revised=False):
    bullets = [
        "".join(piece for piece, _ in bullet["proposed"])
        if revised and (confirmed or not bullet.get("evidence"))
        else bullet["original"]
        for bullet in sample["bullets"]
    ]
    return [
        section("Header", f"{sample['candidate']} · Fictional sample"),
        section("Summary", "Data analyst using SQL and Excel for operations reporting."),
        section("Experience", f"{sample['role']} · {sample['employer']}\n2022–2025\n" + "\n".join(bullets)),
        section("Skills", "SQL, Excel, PostgreSQL" + (", Tableau, Power BI, Jira" if confirmed else "")),
        section("Education", "B.S. in Information Systems"),
    ]


posting = "\n".join(f"{group}:\n" + "\n".join(lines) for group, lines in sample["job"].items())
requirements = extract_requirements(posting)
skills = sorted({name for row in requirements for name in terms(row["phrase"])})
keywords = [{"id": name, "priority": "required", "phrase": name} for name in skills]
responsibilities = [row["phrase"] for row in requirements if row["priority"] == "responsibilities"]
states = {}
for state, confirmed in (("unconfirmed", False), ("confirmed", True)):
    original = resume()
    sources = original + [
        section("Additional experience", bullet["evidence"])
        for bullet in sample["bullets"] if confirmed and bullet.get("evidence")
    ]
    evidence = evidence_for(sources, "synthetic", 1)
    supported = direct_phrases(requirements, evidence) | direct_phrases(keywords, evidence)
    proposed = resume(confirmed, revised=True)
    states[state] = {
        "original": score_document(original, requirements, keywords, supported),
        "proposed": score_document(proposed, requirements, keywords, supported),
    }

fixture = {"methodology": METHOD, "skills": skills, "responsibilities": responsibilities, **states}
(web / "lib/resume-demo-scores.json").write_text(json.dumps(fixture, indent=2) + "\n")

public = web / "public/samples"
public.mkdir(exist_ok=True)
rl_config.invariant = 1  # Avoid timestamps/random IDs in the committed sample PDF.
final = resume(confirmed=True, revised=True)
for kind in ("pdf", "docx"):
    raw = export_document(final, kind)
    if kind == "docx":
        buffer = BytesIO()
        with ZipFile(BytesIO(raw)) as original_zip, ZipFile(buffer, "w") as canonical_zip:
            for entry in original_zip.infolist():
                canonical_zip.writestr(ZipInfo(entry.filename), original_zip.read(entry), ZIP_DEFLATED)
        raw = buffer.getvalue()
    (public / f"applyrix-sample-resume.{kind}").write_bytes(raw)
