# Application Tracker — proposed v1

This is the next independent backend service. No tracker routes, tables, jobs or connectors are shipped by this change. The first release is usable for manual tracking without Job Discovery, Job Matching, recruiter integrations or automated submission.

## Records and ownership

- **Application:** `id`, authenticated `owner`, optimistic `revision`, `status`, `job`, `resume`, `created_at`, `updated_at`. `job` is either a Discovery `JobRef` or a tracker-owned manual job snapshot (`job_id`, `version`, title, organization, optional source URL). A resume reference is `(project_id, version)` for a tailored document or `(resume_id, version)` for an unmodified Studio document. In a draft, the resume can be explicitly unattached. On submission record the exact artifact used; for manual applications with no resume or no known source, record that fact explicitly. Never substitute “latest.”
- **Submission attempt:** `submission_id`, `attempt_id`, `application_id`, job and resume references as used, `source` (`manual` or `connector`), attempt time, outcome, and optional restricted `receipt_ref`. Manual entry records what the user says happened, distinct from a connector receipt. Later retries add attempts instead of overwriting history. A change to draft answers or job destination never rewrites older attempts.
- **Status event:** immutable `event_id`, application ID, previous and new state, `occurred_at`, actor/source and optional reason. Keep a server-assigned order and timestamps; reject stale writes so history and current state agree.
- **Communication link:** `communication_id`, `application_id`, date, direction and channel; message content stays with Recruiter Communication. A manual first release may record equivalent event metadata without a synced inbox.

Use owner-scoped PostgreSQL tables and Alembic migrations in the Tracker service boundary. Store references and minimum display labels, not resume bytes, answers to application forms, access tokens, or recruiter message bodies. Validate ownership of internal references before linking; cross-owner and missing IDs get `404`. Resolve links at read time or mark them unavailable on a deletion notification; do not imply a deleted artifact can still be downloaded. Erasure deletes private Tracker records and queues deletion of derived analytics; bound retention for operational receipts and restrict access. `DELETE` is distinct from archiving; define retention before any connector rollout.

## Proposed API and state rules

| Route | Behavior |
| --- | --- |
| `POST /api/v1/applications` | Create `draft`, accepting a manual job record or exact supported job revision, with optional verified resume reference. Idempotency key scoped to owner and operation. |
| `GET /api/v1/applications` and `GET /api/v1/applications/{id}` | Owner-only paginated list and detail. List may filter by status and archived state; detail returns links and current revision. |
| `PATCH /api/v1/applications/{id}` | Revision-checked update of draft metadata and attachment, or archive/unarchive. Requires explicit fork or new application to change the job after a submission record exists. |
| `POST /api/v1/applications/{id}/submissions` | Record a manual attempt (not a submission command). Verified connector outcomes would later come through an authenticated internal integration. A successful record and its `submitted` status event are one transaction. |
| `POST /api/v1/applications/{id}/transitions` | Apply an allowed workflow transition, preserving status history and revision. |
| `GET /api/v1/applications/{id}/timeline` | Owner-only ordered status, submission and communication metadata, paginated. |

Core progression: `draft → ready_for_review → submitted → interviewing → offer → accepted`. Manual users can record an already-submitted application from `draft` with its first submission record, and may skip unobserved pipeline stages (`submitted → offer`, for example). Submitted or later records may become `rejected` or `withdrawn`; `declined` is an alternative to accepting an offer. Review can return to draft before submission. Terminal corrections require an explicit audited correction, not mutation of prior history. `pending`, `failed`, `manual_required` and `outcome_unknown` describe an attempt, not a confirmed application status. An `outcome_unknown` attempt forbids automatic re-submission until resolved. Connector retries must be provider-idempotent or user-reviewed. A draft can be archived without inventing a submission.

Use `409` for stale revision, invalid transitions and reuse of an idempotency key with a different payload. Exact replays return the original result. Apply record, status, history and outbox changes in one transaction. Deduplicate connector receipts by provider event ID; ignore older events for current-state projection but retain their timeline evidence where valid. Publish versioned, minimal status events for future Career Analytics, which deduplicates on `event_id`. No event stream is required to ship the standalone manual workflow.

## First implementation acceptance

- Create, list, reopen and archive a manual application without any paid service.
- Link and verify an exact, owner-accessible Resume Enhancer or Studio version. Preserve the reference across later retargeting or master edits.
- Record a manual submission and transition through a visible, immutable timeline; simulate stale writes and retry races.
- Verify unauthorized links and cross-owner reads are denied, linked deletions cannot resurrect data, and account erasure covers the new service.
- Test migration, backup/restore and gateway integration independently. Leave connector submission, inbox ingestion and analytics projections out of the first tracker increment.
