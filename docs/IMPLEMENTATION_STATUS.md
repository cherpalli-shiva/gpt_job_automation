# Implementation status

## Shared candidate profile

The candidate profile branch adds migration `0013`, an eight-step resume-first or manual wizard, private draft and revision APIs, and a career overview. Job Discovery and Application Automation reuse existing approvals and route incomplete profiles to onboarding. Resume tools remain available independently. See the [profile contract](CANDIDATE_PROFILE.md). The onboarding update uses a native resume picker, structured addresses, year-precision dates, and [shared reference catalogs](REFERENCE_DATA.md). India has a labeled ROR fallback pending a lawful AISHE bulk export.

## Authentication

The `feature/authentication` branch extends Supabase SSR with verification, resend, recovery, Google PKCE, and validated internal return links. Migration `0012` adds one idempotent app profile per verified subject. Hosted SMTP, Google sign-in and verified identity linking still require operator setup and verification. See [authentication setup](AUTHENTICATION.md).

The hosted Supabase issuer serves signing keys and starts Google OAuth with the expected callback. The [staging database runbook](DEPLOYMENT.md#supabase-staging-database) includes role bootstrap and runtime permissions, rehearsed over verified TLS on isolated PostgreSQL. Hosted schema changes, real email delivery and Google callback verification still require staging credentials and test identities.

## Integrated staging

Staging combines the approved platform UI, Resume Enhancer UI, backend and Supabase authentication through migration `0012`. The [Render staging configuration](DEPLOYMENT.md#persistent-render-staging) includes two Free web services, an approved-tester allowlist, and public commit probes. The optional paid worker remains disabled. Render account connection, hosted migration and provider verification are required before the first persistent deployment. The private Cloud preview uses an isolated PostgreSQL database and fictional data.

### Cursor frontend handover

Recovered the public UI at 78775fe and the Resume Enhancer UI at 188dce2. The public sequence includes the V2 shell (9415819), responsive coverage (c08c2f9), approved branding and icon (49fac70, 80a33e9), marketing pages (1aa4238), progressive enhancement and auth styling (1361c80), mobile/report corrections (43d2987) and contrast (78775fe). The enhancer includes 4ee1d5d, 4ad759f and 5c7e96c, plus the public UI integrations through 188dce2. Cursor's local interrupted task and unpublished edits could not be inspected.

At handover PR 1 targeted feature/cursor/applyrix-ui from feature/applyrix-ui-v2, PR 2 targeted feature/applyrix-ui-v2 from feature/cursor/ui/resume-enhancer and PR 3 targeted feature/cursor/ui/resume-enhancer from the backend. All three were open. The public homepage now presents six product categories, a fictional interactive application journey and a single resume showcase. Detailed resume demonstrations live on the dedicated service page. The planned automation and tracker previews use local component state only.

### Authenticated frontend integration

The Resume Enhancer entry uses the existing Studio import and library controls beside the target form. Confirmed input creates a version-bound project, saves the target and queues a durable job. The project URL carries its private project and job IDs. Refreshing retrieves the backend state. See [the frontend handover](FRONTEND_HANDOVER.md) for the exact backend dependency, validation and preview boundaries.

## Backend completion batch

Verified the authenticated Resume Enhancer workflow against PostgreSQL. The API now reports proposed and approved changed-bullet counts and permits one explicit retry of a failed or cancelled rules-based job. Migration 0011 must precede the API and worker rollout. DOCX table extraction, job description headings and evidence line indexing have regression coverage. The Render Blueprint is ready for a reviewed staging setup. See [backend readiness](BACKEND_READINESS.md#backend-completion-batch) for test results and hosting blockers.

| Area | Status |
| --- | --- |
| Discovery, shared shell and catalog | Implemented on the existing branch baseline |
| PostgreSQL and CI foundation | Compose, Alembic and CI workflow added |
| Public pages | Catalog, service page, supporting information and account forms added. Legal and contact content awaits launch inputs |
| Authentication and dashboard | Supabase adapter, account email flows and token checks implemented. Display-name settings added. Confirmed account erasure and identity removal worker added; live provider verification pending |
| Resume management | PDF/DOCX text import, private database storage, explicit section edits, versioning, restore, original retrieval and exports implemented |
| Matching | Saved target role and deterministic analysis implemented. Project-level requirement extraction, evidence classification and group scoring added. Semantic coverage remains limited |
| Enhancement | Credential-gated skills/projects ordering, review, application and rejection implemented. Independent projects now support evidence-bound rewrites, comparison, clarification and durable jobs. Live provider verification and wider rewrites remain |
| Operations | Bounded AI usage recorded. Administrator-only aggregate usage and storage metrics added. Billing, entitlement enforcement and broader operations remain |
| Quality | Fresh PostgreSQL migration, baseline passed nine Python tests and five Chromium tests; current project results are recorded in TESTING.md. The authenticated browser test uses synthetic identity and AI adapters. Accessibility, load, security review and recovery checks remain |
| Delivery | Local instructions and deployment notes added. Production deployment is pending |

The V2 branding increment centralizes the owner-supplied tokens and self-hosted Inter, unifies public, customer and admin navigation, and adds project progress, alignment cards and comparison styling. Visual review covered nine views at four widths. Original-asset recovery and a broader accessibility review remain open. See DESIGN_SYSTEM.md for provenance and component rules.

### Resume Enhancer workspace

The authenticated intake now previews original PDFs and offers the original DOCX alongside parsed text. The project shows backend queue stages, retains the tracked job URL, and renders original, proposed and approved score rings. Comparison groups employer evidence and sections, exposes validation, and leads to final review and immutable exports. The API replays duplicate enqueues. The workspace can retry a failed or cancelled rules-based job once while its project revision is current. Live AI regeneration requires separate provider authorization and configuration.

The backend integration increment delivers the Cursor contract, generated OpenAPI, real synthetic exchanges, weighted comparison reports, historical score snapshots, an optional credit ledger, ten-role evaluation and a portable API/worker image. Detailed tested/partial/mocked/external classifications and remaining launch gates are in [backend readiness](BACKEND_READINESS.md).

The authenticated workflow audit verified the full source-to-approved-export backend against migrated PostgreSQL (50 tests). The guest phrase checker is separate. The audit added saved version references and replay-safe job retries, with no schema or frontend changes. Live identity/staging integration and real optional model inference still need verification. See the [route and API handoff](FRONTEND_API_CONTRACT.md).

Application Tracker is the next standalone backend service, with a [proposed v1 contract](APPLICATION_TRACKER_CONTRACT.md) but no implementation yet. The [platform architecture](HLD.md) and [integration contracts](SERVICE_INTEGRATION_GUIDE.md) describe the other planned services and their boundaries without enabling them.
