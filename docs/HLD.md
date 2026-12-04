# ApplyRix platform architecture

ApplyRix is a job application automation and career management platform. Resume Enhancer is the first implemented career workflow. The other services below are planned; the architecture does not imply they are available.

## Current deployment boundary

Next.js owns the public catalog, account session and authenticated server gateway. Supabase Auth issues access tokens. FastAPI verifies issuer, audience, expiry and asymmetric signature before accessing owner-scoped data. The browser does not query PostgreSQL directly. Resume Enhancer owns its tables and Alembic migrations; its PostgreSQL-backed worker processes durable generation and optional provider jobs. The default generation path is deterministic and does not require the OpenAI provider. Original resumes are currently stored in PostgreSQL; private object storage migration is prepared but not live. See [backend readiness](BACKEND_READINESS.md).

## Target workflow

```mermaid
flowchart LR
  Profile[Candidate Profile] --> Discovery[Job Discovery]
  Discovery --> Matching[Job Matching]
  Matching --> Enhancement[Resume Enhancement]
  Enhancement --> Review[Application Review]
  Review --> Submission[Authorized Submission]
  Submission --> Tracking[Application Tracking]
  Tracking --> Analytics[Career Analytics]
  Communication[Recruiter Communication] --> Tracking
```

| Service | Boundary and owned records | State |
| --- | --- | --- |
| Candidate Identity | Candidate profile and versioned, explicitly confirmed facts; sign-in remains with Supabase Auth. | Account auth exists; a platform-wide profile is planned. The Resume Enhancer evidence snapshot is not this profile. |
| Job Discovery | Jobs from supported feeds/connectors or manual entry, with source, canonical reference, observed time, and description revisions. | Planned |
| Job Matching | Explainable candidate-to-job assessments referencing a profile revision and exact job revision. | Planned; Resume Enhancer document alignment is a separate, narrower calculation. |
| Resume Enhancer | Source resume and versions, private evidence snapshots, tailoring projects, approved versions, exports and score reports. | Implemented; see the [authenticated integration contract](FRONTEND_API_CONTRACT.md). |
| Job Application Automation | Application review package, explicit submission authorization, connector adapter and attempts/receipts. Calls Resume Enhancer for tailoring and an approved export. | Planned |
| Application Tracker | Application record tying a job, exact resume version, submission history, status and communication links together. | Next independent service; [design contract](APPLICATION_TRACKER_CONTRACT.md). |
| Recruiter Communication | User-authorized messages or imported communication metadata linked to an application; message bodies stay with the owning service. | Planned |
| Career Analytics | Owner-scoped, deduplicated projections of tracker milestones with no need for resume bytes or message bodies. | Planned |

Keep Next.js, FastAPI, PostgreSQL and Alembic. Services may share a PostgreSQL deployment at first, but own their own data and migrations. Do not query another service's tables, add cross-service foreign keys, or let a gateway bypass resource ownership. Use service APIs and opaque, versioned references; service-to-service identity and delegated authorization are design work, not capabilities of the existing user bearer API. Read [integration contracts and delivery order](SERVICE_INTEGRATION_GUIDE.md).

Automation may submit only via supported, permitted integrations with user authorization for the exact reviewed job, destination, answers and resume version. No inferred eligibility, invented answers, access-control or CAPTCHA bypass, or other platform restriction evasion. Unsupported forms, ambiguous inputs and challenges require manual completion. A timeout is not proof of failure or permission to resubmit.
