# API contracts

FastAPI exposes current schemas at `/docs` and `/openapi.json`. The sample `POST /match` is stateless. Production document routes live under `/api/v1/resumes` and require a signed bearer access token.

- Upload sends raw bytes and an `X-Resume-Title` header. The server validates document content and returns version 1.
- List and history support offsets and return up to 50 entries.
- Version creation and restoration require the current base version.
- Original and export downloads are private attachments.
- Job descriptions and analysis operate on the owner's resume. Analysis requires an explicit version.
- Enhancement requires a saved target and a supported section. The response is a suggestion, so saving it requires a separate version write.

Errors include 401 for invalid sessions, 404 for absent or inaccessible documents, 409 for stale versions, 413 for oversized uploads, 422 for invalid input, 429 for AI limits, and 502/503 for service availability.

See [independent tailoring projects](PROJECT_INCREMENT.md) for the project workflow, new data ownership and versioning rules, worker operations, and account erasure requirements.
