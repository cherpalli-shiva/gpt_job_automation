# Service integration guide

## Shipped: Resume Enhancer

The [Cursor contract](FRONTEND_API_CONTRACT.md), [OpenAPI](api/openapi.json) and [synthetic exchanges](api/examples/project-flow.json) describe the existing owner-authenticated API. Reuse those operations for any approved integration rather than adding a second parser, matcher, or rewrite engine. The atomic artifact is a saved `{project_id, version}` pair (`number` in the version endpoint), not a mutable project revision or most recent download. The saved version includes a source snapshot and target label; it does not identify a Job Discovery record.

## Proposed cross-service contracts

These are design contracts, not deployed endpoints or event streams. Serialize IDs as opaque strings. Include the owning service and entity kind when a reference crosses service boundaries. The examples below omit that envelope because the field name fixes the kind.

| Contract | Producer → consumer | Minimal versioned reference or payload |
| --- | --- | --- |
| `CandidateProfileRef` | Candidate Identity → Matching, Enhancement, Application Review | `{profile_id, version}`. Only explicitly cleared fields are disclosed for each purpose. |
| `JobRef` | Discovery or manual intake → Matching, Enhancement, Automation, Tracker | `{job_id, version}` for the exact description and application destination, with display title and organization as a separate minimal snapshot. Job ingest can be retried using a stable provider/source key; job edits create revisions. |
| `MatchRef` | Matching → web, Enhancement | `{match_id, profile_ref, job_ref, methodology}` with evidence pointers, uncertainty and explanation. Match scores do not certify hiring fit or equal document alignment. |
| `TailoringRequest` | Automation/Review → Resume Enhancer | `{request_id, job_ref, source: {resume_id, version}, mode}` with a delegated tailoring grant, from which the trusted caller resolves the exact job text. Result: project/job refs for review, then `TailoredResumeRef` only after a user saves an approved document. Creating a request is not permission to accept changes or submit. |
| `TailoredResumeRef` | Resume Enhancer → Review, Automation, Tracker | `{project_id, version}`. Automation retrieves only the chosen PDF/DOCX for the authorized submission; Tracker stores a reference, not bytes or extracted text. |
| `SubmissionAuthorization` / `SubmissionRef` | Application Review/Automation → Tracker | Expiring/revocable authorization for a specific actor, connector/destination and canonical package digest (job revision, resume version, exact answers/attachments). Attempt references include `{submission_id, attempt_id, outcome, receipt_ref?}`. |
| `CommunicationRef` | Recruiter Communication → Tracker | `{communication_id, occurred_at, direction, channel}` and an application link, created from an authorized channel or explicit user linkage. Do not copy message bodies to Tracker or Analytics. |
| `ApplicationEvent` | Tracker → Analytics | `{event_id, application_id, revision, type, occurred_at, schema_version}` and a minimal tracking milestone. No resume, answers, contact details or message bodies. |

Only the TailoredResumeRef's underlying user-authenticated version and download routes exist today. A future tailoring adapter should validate owner, exact job revision and scoped grant, bind its idempotency key and request digest to one request, and orchestrate the existing project create, target, generation, review and save steps. Public project creation does not accept an idempotency key today: before automating this step, add service-owned request correlation committed with project creation. If a response is lost, resolve that correlation or the recorded job reference before progressing; do not guess, create a second project, or auto-approve. Change to any reviewed field invalidates the package approval and requires new authorization for submission. Do not forward broad browser, admin, or provider credentials to connectors.

For each new service, document authorization on object reads/writes, schema ownership, versioning, and recovery. Derive owner from verified identity and validate referenced data via the owning service. Use explicit audience, scope, expiry and revoke/erasure checks for delegated operations. Use a transaction with an outbox where records must be delivered to another service, and an inbox or unique event ID for deduplication. Reconcile ambiguous submission outcomes by querying a supported receipt endpoint or manual review. Access denial, an unsupported connector, a CAPTCHA, or missing truthful answers marks the work for manual handling.

## Delivery order

1. Integrate and verify the private Resume Enhancer flow, including reports, both exports and real provider evaluation when separately configured.
2. Build [Application Tracker](APPLICATION_TRACKER_CONTRACT.md) independently, starting with manual entries, exact resume-version links and status history. No automation dependency is required.
3. Evolve Candidate Identity, Job Discovery and Job Matching as separately owned contracts. Then add user-authorized review/submission, communication links and analytics. Enable catalog entries only after the backend, UI, availability and entitlement are verified; coordinate the Next.js gateway and catalog changes with the frontend owner.
