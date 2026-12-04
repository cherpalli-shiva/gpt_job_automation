# Backend integration readiness

Baseline b90bf3a. The audit followed the document service introduced at 231213d, the independent project workflow at 5851c1a and the worker, erasure and regeneration changes at 147fc35. No frontend files are part of this increment.

| Area | Baseline finding | Verified end state |
| --- | --- | --- |
| Documents and persistence | Implemented and tested | Original bytes, text extraction, editable sections, immutable versions, restore and PDF/DOCX downloads reused. Invalid empty imports now fail. |
| Identity and ownership | API signature verification and ownership implemented. Hosted integration unverified | Signed synthetic tokens exercise audience/issuer/expiry, other-owner denial, admin role and erasure fencing. Live Supabase mail, recovery and admin deletion need staging credentials. |
| Independent projects | Implemented and tested | Snapshot reuse, optimistic revision checks, clarifications, decisions and independent saved documents retained. Added version-list and frozen-section reads. |
| Matching and parser fidelity | Partial | Known skills and aliases, transferable families, negation, common JD headings and explicit employers supported. OCR, unlabeled employer segmentation, ambiguous multi-column layouts and general semantic matching remain limited. |
| Weighted scoring and historical analysis | Absent | Same seven-category algorithm for source, all proposals and accepted-only draft. New versions persist the actual report, evidence and sections. Older exports remain readable. Historical reports are unavailable for saves before the feature. |
| Tailoring | Bounded deterministic edits and optional provider choice among existing strings | Direct evidence selects tasks, canonical equivalents, action-first rewrites, skills, summary and project emphasis. Optional OpenAI regeneration authors one candidate wording, independently constrained to source-preserving transformations. There is no unrestricted full-document model rewrite. |
| AI controls | Token counts, static quotas and disabled-by-default provider | Shared bounded transport, schema validation, configurable per-user/platform limits, per-call rate snapshots, estimated cost and optional unit holds. Model outputs and failures tested with transport doubles. No real inference or quality rating. |
| Usage and credits | No customer aggregate or commercial balance | Owner dashboard and usage APIs. Opt-in whole-unit ledger, atomic reservations, settlement, stale-hold recovery and isolated balances. Operator grants only. Payments and subscriptions remain outside the release. |
| Worker | PostgreSQL lease queue, idempotency and stale-revision fencing implemented | Per-job lookup added. Local tests exercise duplicate requests, cancellation, crashed-lease recovery and expiry of abandoned credit reservations. A Docker worker completed a queued project against restored PostgreSQL. |
| Deployment and storage | Database originals and local services working. No deployed staging environment | Non-root API/worker image, probes, origin allowlist, private-response headers, safe error IDs, pool settings, CI spec-drift and container checks. Copy manifest and read-back verifier prepared. Live object writes, dual-read cutover, cloud deletion outbox, Render provisioning and production deployment remain pending. |

## Evidence and quality

The ten role fixtures enter the real FastAPI service using signed synthetic identities and a disposable PostgreSQL database. Five import text PDFs and five import DOCX. All ten reproduce the expected ordered sections and directly matched, transferable and missing requirements. Each exercises an evidence-linked experience and project edit, a summary proposal, a prohibited factual edit, acceptance/rejection, unchanged original bytes, immutable report retrieval, ownership checks and round-trip text in both exports. These outcomes describe controlled fixtures. They do not estimate accuracy on the customer population.

| Fixture | Original | Proposed | Approved |
| --- | ---: | ---: | ---: |
| Data Analyst | 57 | 60 | 57 |
| Analytics Engineer | 57 | 60 | 57 |
| Data Engineer | 57 | 60 | 57 |
| Business Analyst | 57 | 60 | 57 |
| Software Engineer | 54 | 57 | 54 |
| DevOps Engineer | 57 | 60 | 57 |
| Cloud Engineer | 57 | 60 | 57 |
| QA Engineer | 57 | 60 | 57 |
| IT Systems Engineer | 59 | 62 | 59 |
| Project Manager | 57 | 60 | 57 |

The consistent pattern is intentional. The test accepts the rewritten bullet and rejects the additional summary. Original direct skill coverage remains the same. Downloadable documents preserve that decision. A separate fixture confirms a new qualification explicitly and shows increased coverage.

Examples include “Using Playwright, I validated 21 checkout scenarios.” → “Validated 21 checkout scenarios using Playwright.” The source is the QA fixture's third experience line (version 1, section 1, line 3). “Worked on Postgres queries for 12 reports.” → “Contributed to PostgreSQL queries for 12 reports.” uses the same source line and a recognized equivalent. A SQL Server target alone generates no such PostgreSQL rewrite. In the checked-in API exchange, the experience sentence retains the tool and all 12 measures. Inspect its evidence_ids against the report's evidence records.

## Operating evidence and open work

Fresh migration and backend verification commands from services/resume-enhancer:

```sh
python -m venv .venv
.venv/bin/pip install -r requirements.txt
# Export DATABASE_URL for a disposable database before migrations and tests.
.venv/bin/alembic upgrade head
.venv/bin/python -m pytest -q
.venv/bin/python export_openapi.py
.venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8010
# In a second terminal with the same database and provider configuration:
.venv/bin/python -m project_jobs
```

A local pg_dump/pg_restore drill recovered all 58 original document digests from its synthetic snapshot. The API container returned ready and healthy, and the worker container completed a new job in one attempt. This drill verifies local binaries and PostgreSQL compatibility. It does not establish hosted recovery time, availability or storage-policy enforcement.

Published artifacts: [Cursor contract](FRONTEND_API_CONTRACT.md), [OpenAPI](api/openapi.json), [verified exchanges](api/examples/project-flow.json), [scoring](SCORING.md), [AI configuration](AI_ARCHITECTURE.md), [deployment and rollback](DEPLOYMENT.md) and [private storage migration](PRIVATE_STORAGE_MIGRATION.md).

The next validation needs an isolated Supabase staging project and deployment authorization. Separately obtain permission for a capped, human-reviewed model evaluation. Track factual preservation, unsupported claims and usefulness across realistic layouts and roles before broadening the accepted rewrite grammar.
