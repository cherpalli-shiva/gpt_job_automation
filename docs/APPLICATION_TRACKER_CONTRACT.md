# Application Tracker — proposed v1

This is the next independent backend service. No tracker routes, tables, jobs or connectors are shipped by this change. The first release is usable for manual tracking without Job Discovery, Job Matching, recruiter integrations or automated submission.

## Records and ownership

- **Application:** `id`, authenticated `owner`, optimistic `revision`, `status`, `job`, `resume`, `created_at`, `updated_at`. `job` is either a Discovery `JobRef` or a tracker-owned manual job snapshot (`job_id`, `version`, title, organization, optional source URL). A resume reference is `(project_id, version)` for a tailored document or `(resume_id, version)` for an unmodified Studio document. In a draft, the resume can be explicitly unattached. On submission record the exact artifact used; for manual applications with no resume or no known source, record that fact explicitly. Never substitute “latest.”
- **Submission attempt:** `submission_id`, `attempt_id`, `application_id`, job and resume references as used, `source` (`manual` or `connector`), attempt time, outcome, and optional restricted `receipt_ref`. Manual entry records what the user says happened, distinct from a connector receipt. Later retries add attempts instead of overwriting history. A change to draft answers or job destination never rewrites older attempts.
- **Status event:** immutable `event_id`, application ID, previous and new state, `occurred_at`, actor/source and optional reason. Keep a server-assigned order and timestamps; reject stale writes so history and current state agree.
- **Communication link:** `communication_id`, `application_id`, date, direction and channel; message content stays with Recruiter Communication. A manual first release may record equivalent event metadata without a synced inbox.

Use owner-scoped PostgreSQL tables and Alembic migrations in the Tracker service boundary. Store references and minimum display labels, not resume bytes, answers to application forms, access tokens, or recruiter message bodies. Validate ownership of internal references before linking; cross-owner and missing IDs get `404`. Resolve links at read time or mark them unavailable on a deletion notification; do not imply a deleted artifact can still be downloaded. Erasure deletes private Tracker records and queues deletion of derived analytics; bound retention for operational receipts and restrict access. `DELETE` is distinct from archiving; define retention before any connector rollout.

## Proposed persistence

Tracker owns these owner-scoped records in its own PostgreSQL schema. Keep opaque references to other services, validate them through their owning API, and store safe display labels for unavailable or retired links.

| Entity | Key data and constraints |
| --- | --- |
| `tracker_jobs` and `tracker_job_versions` | Owner, stable job ID, version, title, employer and optional source URL, employer location and posting date. An immutable version belongs to one job. Discovery entries reference an exact Discovery revision and persist display fields used at save time. Manual URLs are plain text. |
| `saved_jobs` | Owner, exact job revision, `saved_at`, optional `archived_at`. Unique per owner and job. Saving a job never creates or submits an application. An application can be created from an exact saved revision. |
| `applications` | Owner, revision, exact job revision, draft resume reference, current status, optional archive timestamp, `created_at` and `updated_at`. Application and submission views expose a user-entered `applied_on` when only a date is known, and the first confirmed successful attempt's timestamp when known. |
| `submission_attempts` and `application_events` | Immutable job/resume reference used, attempt time, medium, outcome and restricted receipt reference. Append actor, source, status transition and sequence to the event stream. Use `(application_id, sequence)` for ordering within an application, including backdated entries. |
| `interviews` | Application ID, round label, stage such as screening, technical, panel, or final, and state such as scheduled, completed, cancelled or no-show. Record scheduled instant, IANA time zone and optional end time. Scheduling an interview leaves the higher-level application status explicit. |
| `follow_ups` | Application ID, reminder subject, due instant, IANA time zone and state such as open, completed or cancelled. Manual v1 surfaces due and overdue reminders in the app. Outbound delivery would require a separate notification contract and user consent. |
| `application_notes` | Application ID, note ID, plain-text body, author and server timestamps. Scope reads, updates and deletion to the authenticated owner. Exclude bodies from logs, receipts, analytics and connector payloads. |
| `request_receipts` and `tracker_outbox` | Persist idempotency key, canonical request digest and response reference within the write transaction. Store minimal event payload and delivery marker for later authorized integration. Delete receipts under a documented retention schedule. |

Use composite owner-and-ID foreign keys inside the Tracker schema and an owner predicate on every read or update. Use unique constraints on resume attachment discriminators and exact version identifiers where applicable. Validate child ownership through its application. Index owner and status for pagination, application plus event sequence for history, and owner plus due instant for open reminders. Store event instants in UTC. Keep date-only data separate from inferred timestamps. A newly edited job version never rewrites a previously used job record.

## Proposed API and state rules

| Route | Behavior |
| --- | --- |
| `POST /api/v1/tracker/jobs` and `POST /api/v1/tracker/jobs/{id}/versions` | Create a manual job and append revised job details. Return the immutable revision and its display fields. |
| `POST /api/v1/saved-jobs` and `GET /api/v1/saved-jobs` | Save an exact owned or published job revision and list saved jobs for the owner. Filter by archive state. |
| `PATCH /api/v1/saved-jobs/{id}` | Reopen or archive a saved job under the owner. |
| `POST /api/v1/applications` | Create `draft`, accepting a manual job record or exact supported job revision, with optional verified resume reference. Idempotency key scoped to owner and operation. |
| `GET /api/v1/applications` and `GET /api/v1/applications/{id}` | Owner-only paginated list and detail. List may filter by status and archived state; detail returns links and current revision. |
| `PATCH /api/v1/applications/{id}` | Revision-checked update of draft metadata and attachment, or archive/unarchive. Requires explicit fork or new application to change the job after a submission record exists. |
| `POST /api/v1/applications/{id}/submissions` | Record a manual attempt (not a submission command). Verified connector outcomes would later come through an authenticated internal integration. A successful record and its `submitted` status event are one transaction. |
| `POST /api/v1/applications/{id}/transitions` | Apply an allowed workflow transition, preserving status history and revision. |
| `GET/POST /api/v1/applications/{id}/interviews` and `PATCH /api/v1/applications/{id}/interviews/{interview_id}` | List, schedule, reschedule or close an interview round. |
| `GET/POST /api/v1/applications/{id}/follow-ups` and `PATCH /api/v1/applications/{id}/follow-ups/{follow_up_id}` | List application reminders and create, complete or cancel one. |
| `GET /api/v1/follow-ups?due_before=…` | List the owner's due and overdue reminders with a bounded cursor. |
| `GET/POST /api/v1/applications/{id}/notes` and `PATCH/DELETE /api/v1/applications/{id}/notes/{note_id}` | Owner-only plain-text notes. |
| `GET /api/v1/applications/{id}/timeline` | Owner-only ordered status, submission and communication metadata, paginated. |

Core progression: `draft → ready_for_review → submitted → interviewing → offer → accepted`. Manual users can record an already-submitted application from `draft` with its first submission record, and may skip unobserved pipeline stages (`submitted → offer`, for example). Submitted or later records may become `rejected` or `withdrawn`; `declined` is an alternative to accepting an offer. Review can return to draft before submission. Terminal corrections require an explicit audited correction, not mutation of prior history. `pending`, `failed`, `manual_required` and `outcome_unknown` describe an attempt, not a confirmed application status. An `outcome_unknown` attempt forbids automatic re-submission until resolved. Connector retries must be provider-idempotent or user-reviewed. A draft can be archived without inventing a submission.

Use `409` for stale revision, invalid transitions and reuse of an idempotency key with a different payload. Exact replays return the original result. Apply record, status, history and outbox changes in one transaction. Deduplicate connector receipts by provider event ID; ignore older events for current-state projection but retain their timeline evidence where valid. Publish versioned, minimal status events for future Career Analytics, which deduplicates on `event_id`. No event stream is required to ship the standalone manual workflow.

Child writes carry the expected application revision and return the updated revision. Apply transition, event and receipt changes in one transaction. Use a stable cursor for lists with a bounded limit. Future automation submits signed, scoped and expiring outcome events, tied to the reviewed job revision, exact resume version and package digest. Verify the subject and authorization before recording the outcome. Tracker owns status changes and consumes receipts idempotently from separately authorized connectors.

## First implementation acceptance

- Save a job, create a manual application from its exact revision, and list, reopen and archive both records. Verify notes, interview rounds and due reminders.
- Link and verify an exact, owner-accessible Resume Enhancer or Studio version. Preserve the reference across later retargeting or master edits.
- Record a manual submission and transition through a visible, immutable timeline; simulate stale writes and retry races.
- Verify unauthorized links and cross-owner reads are denied, linked deletions cannot resurrect data, and account erasure covers the new service.
- Test migration, backup/restore and gateway integration independently. Leave connector submission, inbox ingestion and analytics projections out of the first tracker increment.
