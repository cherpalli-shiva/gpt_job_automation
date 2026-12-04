# Architecture and implementation

The Next.js frontend owns navigation and the public catalog. FastAPI owns resume processing. The production release requires PostgreSQL for project state and version history, private object storage for uploads, and standards-based authentication with server-side ownership checks. AI calls belong behind a provider interface with evidence validation and usage tracking.

1. Establish the repository and platform shell.
2. Add Resume Enhancer on feature/resume-enhancer, with local matching and API tests first.
3. Implement authenticated project storage, parsing, editing, provider integration, and exports.
4. Add operations, CI deployment checks, and browser and security verification.
