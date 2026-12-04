# Low-level design

- `main.py` registers routes and redacts validation failures.
- `security.py` validates the configured issuer's asymmetric tokens.
- `resume_api.py` provides owner-scoped document and immutable version operations.
- `documents.py` extracts bounded PDF/DOCX text and exports a single-column template.
- `job_api.py` stores one confirmed target role per resume. `analysis.py` computes reproducible evidence and scores against a selected version.
- `enhancement.py` reserves usage before calling a provider and validates that proposed indices retain the original lines.

The upload transaction establishes version 1. Concurrent writes lock the resume row and compare the caller's base version. Restoring creates another version. Failed AI calls consume a request reservation and return HTTP 502. No server follows job-description URLs.
