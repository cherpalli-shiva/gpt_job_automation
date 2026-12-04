# Independent tailoring projects

Baseline: feature/resume-enhancer at 231213d. The original Studio and its resume-level target remain available.

## Customer workflow

Open an existing resume or import a supported file in Studio. Review or correct the sections, save a version, select **Tailor this saved version for a job**, and confirm its evidence. Multiple projects can share the confirmed snapshot. Renaming, duplicating, archiving and deleting operate on the project. A duplicate starts with independent decisions and a fresh export history. Reopening the project URL retrieves its last saved state. Search uses the project name and the archive filter.

Save a job description and inspect its required, preferred, responsibility and contextual requirements. Short skill lists are normalized. Compound experience requirements retain their original text. Each match links to source lines and includes its classification, reason and recommended action. The group percentage gives equal weight to each requirement. Direct matches earn one point, partial matches half a point and transferable matches a quarter point. Missing and unresolved evidence earn zero.

For an unresolved requirement, save an answer or skip it. A yes or explanation requires written context. The separate confirmation checkbox adds that context as evidence for this project. Changing the answer clears affected draft suggestions. Earlier saved exports retain their source data. Additional statements stay separate from historical employer entries.

Conservative mode tightens reviewed wording patterns. Targeted mode prioritizes directly matched passages, derives a summary from confirmed standalone skills, and normalizes supported skills lists. Deep mode also proposes moving an intact relevant projects section earlier. Rewrites retain source facts. Users can reject or accept individual suggestions and edit clarity suggestions within supported wordings. Bulk acceptance excludes user-added statements requiring individual confirmation. Save a version to freeze the accepted result. The existing PDF and DOCX exporters render the selected project version.

## Example and provenance

A fixture's first experience line reads “I developed Power BI reports in order to track 12 measures.” With Power BI required, the proposal is “Developed Power BI reports to track 12 measures.” Its evidence ID identifies the source resume, saved version, section and line, such as `<resume-id>:v1:s1:l1`. The employer context, original tool and number remain in the source snapshot.

The mobile browser fixture declares Python and SQL as separate confirmed skill lines. For a role requiring SQL, the generated summary reads “Technical focus: SQL.” It cites the SQL line. The engine preserves the Python source. An invented certification from a provider test double failed validation and left the project revision unchanged.

## Persistence and API

| Migration | Storage |
| --- | --- |
| 0005_tailoring_projects | Candidate evidence snapshots, independent project workflow JSONB, immutable project version sections and provenance |
| 0006_project_jobs | Durable job IDs, revisions, attempts, leases and completion states |
| 0007_account_erasure | Identity removal requests and a database trigger to fence stale writes |
| 0008_project_rewrite_jobs | Distinct requests for provider regeneration of an individual change |

All document and project operations use the authenticated owner. The project base is `/api/v1/projects`. Mutations operate against the caller's last observed project revision.

| Method | Path relative to project base | Purpose |
| --- | --- | --- |
| POST, GET | / | Confirm a source snapshot and create a project, or list projects with search, archive and offset filters |
| GET, DELETE | /{id} | Resume or remove an owned project |
| POST | /{id}/metadata, /{id}/duplicate | Rename, change archive status or copy a project |
| POST | /{id}/target, /{id}/answers/{requirement} | Analyze a target or record clarification |
| POST | /{id}/generate | Generate bounded local changes |
| POST | /{id}/suggestions/{suggestion}, /{id}/suggestions/{suggestion}/edit, /{id}/bulk-accept | Decide, validate a wording edit or accept eligible pending changes |
| POST | /{id}/versions | Freeze the current accepted changes and their provenance |
| GET | /{id}/versions/{number}/{pdf or docx} | Download a specific saved version |
| POST, GET | /{id}/jobs | Enqueue a rules-based run or read recent statuses |
| POST | /{id}/jobs/{job}/cancel, /{id}/jobs/regenerate/{suggestion} | Cancel a job or enqueue provider regeneration |

`POST /api/v1/account/delete` requires a recent password authentication claim and exact confirmation text. Local erasure removes resumes, projects, profiles and usage rows in one transaction. Dependent versions and jobs cascade. A subject digest prevents stale JWTs from recreating data. The worker deletes the identity via the configured Supabase admin API. Successful removal clears the pending raw subject. Failed identity removals retry up to five times and require operator attention after exhaustion. Backup erasure and digest retention still require an operating policy.

## Live configuration

Use the local commands in README. Export DATABASE_URL for both API and worker. For Supabase, configure the web server with APP_ORIGIN, SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. Configure the API and worker with AUTH_ISSUER set to the project's HTTPS auth/v1 endpoint. Configure the documented email callback and recovery URLs, mail sender, asymmetric signing key and audience. Account removal also requires the backend-only SUPABASE_SERVICE_ROLE_KEY in both processes. Verify against a disposable identity in a real test tenant before launch.

Project generation uses deterministic rules by default. For authorized live regeneration, set ENABLE_PAID_AI=true, OPENAI_API_KEY and OPENAI_MODEL on API and worker. The model must support Chat Completions structured JSON output. Each request sends one evidence line, prevalidated wording choices and its matching requirements, with an 8,000-byte input cap and a 512-token output cap. Model output must cite the exact evidence ID and match an independently checked wording option. Failed paid requests have no automatic retry. The shared rolling limits are five requests per owner and 100 across the platform per day. No paid call was made during development.

## Validation and limitations

The baseline passed nine Python and five Chromium tests. Three synthetic parsing text fixtures recovered four expected date ranges, two explicitly labeled employer fields and three degree fields. A separate DOCX fixture exercised headers, footers and a table. These are regression observations on constructed documents. Accuracy on diverse real resumes, unlabeled employers, multi-column PDFs and ambiguous roles remains unmeasured.

Open work includes grouped employment and education records with field-level evaluation, a cross-resume editable candidate identity, reusable clarification evidence across projects with consent, wider domain and qualification coverage, project status filters beyond archive, richer headline and free-form rewrites with independent factual verification, and a before/after score validated against human judgments. Project-only confirmation is intentional. Bulk acceptance applies only low-risk verified changes. Job progress is reported by lifecycle state. Public customer use requires live provider and identity verification, an erasure recovery drill and an operational security review.

Recommended next increment: build a labeled, layout-diverse parsing and tailoring evaluation set; use it to measure claim preservation and false direct matches before expanding the rewrite vocabulary.
