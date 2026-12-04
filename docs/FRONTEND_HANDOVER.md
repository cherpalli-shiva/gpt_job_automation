# Resume Enhancer frontend handover

The public UI was integrated from feature/applyrix-ui-v2 at 0d17d9c. The frontend base was 188dce2. The previous Cursor commits and open pull request bases are recorded in IMPLEMENTATION_STATUS.md.

## Run the integrated workspace

Use a separate checkout of the backend at f0974a8e3e6e7981d4942421523428d806ca2801 or a verified compatible revision. In that checkout follow the backend README to configure PostgreSQL, apply Alembic migrations, start FastAPI and start the PostgreSQL job worker. Set RESUME_SERVICE_URL on the web server to that API origin. Configure the web SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and APP_ORIGIN for the same deployment as the backend AUTH_ISSUER. From apps/web run npm ci, npm run build and npm run start. For authenticated tests set APPLYRIX_TEST_SERVICE_DIR to the absolute backend service directory containing its venv and run the worker against the isolated test database. CI pins the provider separately so advancing either feature branch cannot silently change the tested interface.

## Routes and review

| Route | Behavior |
| --- | --- |
| /dashboard/resume-enhancer | Select a saved source or import a PDF/DOCX, inspect its parsed sections, confirm the evidence and submit the target. |
| /dashboard/resume-enhancer/studio | Edit, save, restore and export source versions with the existing Studio. |
| /dashboard/resume-enhancer/projects?project=ID&job=ID | Retrieve the exact queued job until terminal status. Load the project again when it finishes. If saving the target or enqueueing fails after creation, the intake links to the saved project. |
| /dashboard/resume-enhancer/projects?project=ID | Inspect job alignment, make clarifications, review original and proposed documents and individual changes, save and download the approved version. |
| /demo | Public walkthrough with fictional data. |
| /services/job-application-automation and /services/application-tracker | Planned services with browser-local, fictional examples. |

## Provider contract and limits

The authoritative schemas live in docs/FRONTEND_API_CONTRACT.md and docs/api/openapi.json on the backend branch. The existing same-origin gateways forward bearer-authenticated requests. The frontend consumes project, target, jobs, report, suggestions and immutable version endpoints. All seven score categories and their original, proposed and final totals come from the report. The displayed delta subtracts returned totals. Employer identification uses the backend evidence groups. Unknown employer labels stay unknown. The count of changed experience bullets includes clarity changes in recognized experience sections. The underlying API models lines and cannot reliably distinguish a prose paragraph from a typographic bullet.

The backend permits editing and provider regeneration for clarity suggestions. Other suggestion types have accept and reject controls. Regeneration needs approved live credentials, and older saved versions may predate immutable JSON reports. PDF and DOCX downloads remain available for these versions. Keyword and responsibility denominators can be empty. The public tracker and application automation have no live submission, message or tracker endpoints.

The preview uses fictional documents, one isolated local account, private PostgreSQL databases and a loopback-only local Supabase Auth server. Only the Next.js port is exposed through the owner's authenticated Cloud preview. Paid inference and registration are disabled. Keep temporary credentials out of Git. Hosted email, paid regeneration and a production deployment were outside this verification.

## Verification

The Chromium public suite passed 23 tests spanning 375, 390, 430, 768, 1024, 1440 and 1920 CSS pixels. The authenticated Chromium suite passed 9 tests against the pinned API, migrated PostgreSQL and a running worker. It exercised DOCX import, malformed-PDF handling and both export formats with synthetic inputs, approval, restoration, drop handling and mobile layout. The WebKit mobile suite passed 10 tests, including enlarged text, reduced motion and interactive controls. A separate browser sign-in through local Supabase Auth retrieved the seeded project's seven-category report at 390px. These are browser-engine checks rather than measurements on a physical iPhone.

See the [public previews, intake, report, evidence review and Studio screenshots](screenshots/frontend-handover).
