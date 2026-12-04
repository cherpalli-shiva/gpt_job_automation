# Threat model

| Threat | Current control | Launch work |
| --- | --- | --- |
| Cross-tenant document reads and writes | Signed JWT verification and owner-scoped queries | Review indirect access and add authenticated browser coverage |
| Stale edits | Row lock, base version and 409 conflict | Test high concurrency under production traffic |
| Invalid document and resource exhaustion | Format and size checks, bounded PDF pages and DOCX expansion | Isolate parsing and add malware policy and distributed rate limiting |
| Session theft or CSRF | Server-managed cookies and origin checks on gateway mutations | Review provider configuration, TLS and cookie handling in the deployed topology |
| Prompt injection or factual fabrication | Provider can only reorder existing lines and output is validated | Expand adversarial test coverage before allowing broader generation |
| Privacy or retention failures | Private database, original attachment, no-store responses | Publish retention, backup erasure and account deletion policy |

The current development configuration is unsuitable for public customer documents until these launch controls and provider settings are verified.

See [independent tailoring projects](PROJECT_INCREMENT.md) for the project workflow, new data ownership and versioning rules, worker operations, and account erasure requirements.
