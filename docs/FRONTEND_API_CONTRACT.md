# Resume Enhancer integration contract

The checked-in [OpenAPI 3.1 specification](api/openapi.json) describes the FastAPI origin. The running origin also serves `/openapi.json`. Regenerate with `python export_openapi.py` from services/resume-enhancer. Paths below start at `/api/v1`. The existing Next.js server adapters forward `/api/documents` to `/api/v1/resumes` and `/api/projects` to `/api/v1/projects`. A server-side client may also call FastAPI directly. Treat all resume, evidence, provider and error strings as plain text.

## Authentication

Use Supabase Auth for signUp, signInWithPassword, verifyOtp or exchangeCodeForSession, getUser, resetPasswordForEmail, updateUser and signOut. Follow the configured email redirect allowlist. Send the resulting access token as Authorization Bearer on every private FastAPI request. A publishable key alone cannot authorize API reads. Keep session cookies on the web origin and apply origin/CSRF checks when proxying writes. The API verifies issuer, subject, audience, expiry and RS256/ES256 signature. Refresh an expired session with Supabase once, then request sign-in. Never send service-role credentials to the browser.

## Customer sequence

| User action | HTTP contract |
| --- | --- |
| Upload and parse | POST /resumes with raw PDF or DOCX bytes, X-Resume-Title header, maximum 5 MiB. No multipart wrapper. 201 returns id, title and version with parsed sections. Password-protected, unreadable and oversized documents fail. |
| Select or preview master | GET /resumes?offset=0 lists up to 50 owned resumes. GET /resumes/{id} includes current version and sections. GET /resumes/{id}/original downloads the original bytes. |
| Save reviewed edits | POST /resumes/{id}/versions with base_version and ordered sections. POST /resumes/{id}/restore with base_version and target_version creates a new version. GET /resumes/{id}/versions or /versions/{number} for history and preview. |
| Confirm and create project | POST /projects with resume_id, version, name and confirm_evidence=true. Retain returned project id and revision. |
| Resume project | GET /projects?search=&archived=false&offset=0 or GET /projects/{id}. The latter contains profile.sections, profile.evidence, parsing_review, workflow, alignment and approved preview. |
| Set target and analyze | POST /projects/{id}/target with revision, title, company and description. Server extracts and matches requirements. Read workflow.matches including stable requirement and evidence IDs. Replacing the target clears working answers and decisions. |
| Clarify | POST /projects/{id}/answers/{requirement_id} with revision, answer, context and confirm_for_project. A positive answer needs at least 15 characters of supporting context. |
| Generate | POST /projects/{id}/jobs with revision and mode (targeted by default). Returns 202 and job id. Existing synchronous POST /generate uses the same rules. |
| Monitor | GET /projects/{id}/jobs lists the ten most recent jobs. Poll while pending/running. On completed reload the project. Failed exposes a safe error. Cancel a pending/running job with POST /jobs/{job_id}/cancel. |
| Compare | workflow.suggestions exposes original, proposed, target_id, requirement_ids, evidence_ids, section, explanation (reason), risk, validation and decision. profile.sections is the imported snapshot, preview contains accepted changes only. |
| Accept/reject/edit | POST /projects/{id}/suggestions/{suggestion_id} with revision and decision (pending/accepted/rejected). POST the same path + /edit with revision and proposed. An unsupported edit returns 422. POST /projects/{id}/bulk-accept accepts pending verified low-risk changes. |
| Regenerate | POST /projects/{id}/jobs/regenerate/{suggestion_id} with revision for a supported clarity change. The configured provider is optional. Disabled returns 503. |
| Approve and export | POST /projects/{id}/versions with revision. 201 increments workflow.version. GET /projects/{id}/versions/{number}/pdf or /docx returns attachment bytes. Master exports use /resumes/{id}/versions/{number}/export/{pdf or docx}. |
| Manage | POST /projects/{id}/metadata or /duplicate, DELETE /projects/{id}?revision=N. Separate project copies have independent decisions. |

Supply the latest revision for every project mutation that takes a revision. On 409 refetch and ask the user to reconcile conflicting edits. Polling uses read requests. Do not retry a write automatically after an ambiguous response. For document and project resources, 404 covers a missing or inaccessible resource. 413 indicates file size, 422 invalid data, 429 usage throttling, 502 invalid provider response and 503 missing configuration or unavailable dependency. The wire error is {"detail":"message"}. Treat reported scores as estimates.

## Baseline capability boundaries

The legacy alignment object reports percentages per required/preferred/responsibility/context group. It does not supply a weighted 100-point resume score. Initial contracts for dashboard totals, score triplets, keyword/responsibility and employer coverage, supported additions, a downloadable historical analysis and user credit balances were absent. Do not synthesize any of these from list length, sample data or a client-side formula. Additive endpoints and their examples are documented below as verified.

## Verified additive reporting endpoints

| GET path | Response and integration guidance |
| --- | --- |
| /dashboard | Owner totals for resumes, active_projects, archived_projects and saved_project_versions. |
| /usage | Rolling 24-hour request count, daily_request_limit, input_tokens, output_tokens, estimated_usd, unpriced_requests and credit_balance. Null cost means incomplete pricing or usage. Null credit balance means the commercial ledger is unconfigured. |
| /projects/{id}/jobs/{job_id} | Poll the exact job returned by enqueue. Older jobs remain addressable after falling off the recent list. |
| /projects/{id}/report | After target submission returns methodology, revision, requirements and three complete document scores. Before a target, returns 409. |
| /projects/{id}/versions/{number}/report | Immutable JSON report captured alongside the approved export. A historical version created before migration 0009 returns 409. Document downloads still work. |

Read original.total, proposed.total and final.total. Each categories entry reports integer points, maximum, matched and possible. The original uses the selected immutable source version. Proposed previews all verified suggestions, including rejected and review-required alternatives. Final previews accepted changes only. Use final for export and approved score. Never treat a proposed change as authorized. Use sections.original/proposed/final for a full document comparison. changes contains per-target before/after text and decisions. An edit resets its decision to pending.

matched_skills and missing_skills describe canonical JD technologies in the original. supported_skills_added is the proposed-minus-original set of evidenced JD technologies, including explicitly confirmed clarifications. It can be empty even after a successful rewrite. requirements carries direct, partial, transferable, missing and requires-confirmation evidence classifications. keywords and responsibilities are denominators. Each score lists keyword_hits and responsibility_hits for that document. employers groups explicitly labeled employment evidence and matched requirement IDs. An unknown employer is null. Resolve evidence IDs against GET /projects/{id}. For saved reports, the exact three document bodies and the change evidence IDs are frozen.

See the [scoring specification](SCORING.md) and [exercised synthetic API exchange](api/examples/project-flow.json). The report is JSON, while PDF/DOCX endpoints export the resume.

GET /projects/{id}/versions?offset=0 lists up to 50 saved project versions newest first. GET /projects/{id}/versions/{number} returns the frozen sections for both legacy and new saves. Each new report includes an evidence array containing the snapshot's actual cited source lines, including project-confirmed clarifications. remaining_daily_requests in /usage is the remaining per-user call allowance. A separately enforced platform cap can be reached sooner. For support, retain the X-Request-ID header from the response.

### Auth callback and erasure integration

Register via Supabase signUp({email,password,options:{emailRedirectTo}}) with APP_ORIGIN/auth/confirm. With email verification enabled a user can exist while session is null. Login returns a Supabase session on success. The web callback accepts a PKCE code or token_hash with type email, signup or recovery. Recovery uses APP_ORIGIN/auth/confirm?flow=recovery and routes to /reset-password. Sign-out uses local session scope. GET user or verify claims on protected routes. Supabase auth error payloads come from the Supabase SDK. Show a generic response to password-recovery requests. Neither the backend contract nor its fixtures issue real session credentials.

POST /api/v1/account/delete takes {"confirmation":"DELETE MY ACCOUNT"} and a bearer token with a password AMR within five minutes. Success returns 202 with status=local_data_removed and identity=scheduled_for_removal. Handle 403 by prompting for fresh password authentication. Live identity removal needs the backend Supabase administrator credential.

With credit metering enabled, credit_balance is the owner's available whole usage units after reservations. Zero is a real empty balance. With metering disabled it is null. Insufficient units return 429. Rule-based project generation consumes no credits. Balances are backend-owned. There is no public grant or payment endpoint.
