# Project discovery

The cloud checkout tracks feature/resume-enhancer at 55859af. Main was observed at 12cc19e. The checkout was clean before this phase. Historical Windows references E:\apply_rix, E:\resume-enhancer and E:\jobpilot_dashboard are unavailable. Searches under /workspace, /mnt and /media found only the current Resume Enhancer service. There is no accessible earlier implementation to assess or reuse.

Reuse the existing Next.js catalog, dashboard and FastAPI phrase comparison. The baseline had no database, authentication, upload parser, versioning, CI, or committed test suite. The existing HTTP smoke check established a working web-to-service connection. Node 24, Python 3.12, Chromium and Docker are available. There are no configured Supabase or OpenAI bindings.

Implement the persistent document workflow within the current service branch. Keep the original bytes immutable, keep user identity at the API boundary, and treat comparisons as evidence rather than a hiring score.
