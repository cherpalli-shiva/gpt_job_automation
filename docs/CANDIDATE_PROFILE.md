# Shared candidate profile

## Ownership and data

Migration `0013_career_profiles` adds one `career_profiles` row per verified Supabase subject and append-only `career_profile_revisions`. The aggregate stores the current draft in bounded JSONB. An approval makes a new immutable revision and clears the draft in one transaction. An existing approval stays available to services while a newer draft is edited. Draft and approval writes share optimistic revisions. The first write creates the row idempotently, and two simultaneous writes to revision 0 result in one successful write and one conflict.

`account_profiles` continues to describe the login account. The existing `candidate_profiles` table continues to hold Resume Enhancer evidence snapshots. No service copies career profile data into either table. Resume Studio originals and saved versions remain independent. The career source contains only an owned resume ID and the immutable version number used for the proposal. If the user removes the source resume, the approved profile remains, and its original can no longer be previewed. Account erasure removes the career profile and its revisions together with existing account data.

The API accepts up to 100 employment records, 60 education records, 80 certifications, 80 projects, 300 skills and 100 bullets per employment bullet group. All repeatable records use stable UUIDs. Profile payloads have a 240,000-byte serialized limit. Complete requires first and last name, an application contact email, one primary target role, and a job market. Other fields remain optional. Employment duration counts the union of calendar months with known start and end months, or through the current month for an ongoing role. The projection uses the approval date for reproducible results. Incomplete periods do not count.

## API and service integration

Require the owner's verified bearer session on every endpoint. The web gateway forwards `/api/career-profile` to `/api/v1/career-profile` and verifies the origin for writes. Use the service's [OpenAPI document](api/openapi.json) for request and response schemas.

| Method and path relative to `/api/v1/career-profile` | Behavior |
| --- | --- |
| `GET /` | Owner-only editor view. Returns the draft if present, otherwise the latest approval or defaults. |
| `GET /status` | Readiness, completion, persisted wizard step, and approval revision. Safe to use for service entry. |
| `POST /draft` | Save `{revision, step, profile, source}` and return the next revision. Use revision 0 before the first save. |
| `POST /complete` | Explicit approval with the same payload. Validates the minimum fields and atomically selects the new approved revision. |
| `POST /import` | Propose structured data from `{resume_id, version?}`. It checks resume ownership and returns source sections and warnings without writing a profile. `institution_matches` supplies up to five exact, alternate-name or acronym candidates per imported education ID. The user chooses a match or retains the original name. Omitted version selects the latest saved Studio version. |
| `GET /professional?revision=N` | Approved-only projection for professional matching or search. Omitting the revision selects the latest approval. |
| `GET /revisions/{revision}` | Owner-only historical profile for explicit review of an exact approval. |

A service entry uses `approved_revision` to determine whether onboarding is needed. Use the professional projection for authorized matching. It excludes DOB, detailed address, contact channels, eligibility, current compensation, and free-text evidence such as responsibility bullets. US and India preferences persist separately. The projection provides the selected market and its expected salary or CTC, preferred locations, work arrangements and target roles. A future application should keep the exact approved profile revision and the exact resume artifact used, following the [Tracker specification](APPLICATION_TRACKER_CONTRACT.md). Request a separate restricted projection before using eligibility or application contact fields for another service.

A stale revision returns `409` and requires reconciliation before saving. An unavailable or unowned resume or approval returns `404`. The API does not log resume or profile bodies. No external inference is used, and extracted information enters a draft only. The parser supports text-readable PDF/DOCX and proposes common resume fields from clear headings and labels. Review ambiguous layouts against the retained source. Year-only dates retain their precision and do not count toward experience unless the month is known. DOCX preview shows extracted text alongside the unchanged original download. The application does not infer private fields or persist inferred values as confirmed without review.

Job Discovery and Application Automation use the shared onboarding gate. Job Matches, Saved Jobs, Tracker, and Recruiter Assistant remain planned. Resume Studio and Resume Enhancer are independent. Before rolling this branch out to a staging database, use the migration role to apply `0013` and refresh the restricted runtime grants.

[Reference datasets](REFERENCE_DATA.md) document the source coverage, licenses and shared catalog endpoints. Structured addresses and institution choices are optional additive JSON fields. Historical display names, older free-text locations and approved versions stay available.
