# API contracts

FastAPI exposes current schemas at `/docs` and `/openapi.json`. `POST /match` is a stateless sample and does not create enhancement projects. Customer document and tailoring routes live under `/api/v1/resumes` and `/api/v1/projects` and require a signed bearer access token. See the [Cursor route and field guide](FRONTEND_API_CONTRACT.md), [OpenAPI](api/openapi.json), and [verified example responses](api/examples/saved-version-flow.json).

- Upload sends raw bytes and an `X-Resume-Title` header. The server validates document content and returns version 1.
- List and history support offsets and return up to 50 entries.
- Version creation and restoration require the current base version.
- Original and export downloads are private attachments.
- Independent projects bind an immutable source version and accept the complete target description. Analysis, clarifications and evidence-backed suggestions are scoped to that project.
- Suggestions are proposals until accepted. Saves freeze the accepted document and a JSON analysis report; report scores distinguish original, proposed and accepted-only final. The separate PDF/DOCX endpoints export the resume.
- The saved project version exposes `{project_id, number}` and its frozen target label. A deleted master clears the nullable source resume link without invalidating the saved project version.

Errors include 401 for invalid sessions, 404 for absent or inaccessible documents, 409 for stale versions, 413 for oversized uploads, 422 for invalid input, 429 for AI limits, and 502/503 for service availability.

See [independent tailoring projects](PROJECT_INCREMENT.md) for project data and erasure rules, and the [service integration guide](SERVICE_INTEGRATION_GUIDE.md) for proposed contracts that are not yet deployed.
