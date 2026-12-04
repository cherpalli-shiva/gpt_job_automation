# Database design

```mermaid
erDiagram
  RESUMES ||--|{ RESUME_VERSIONS : contains
  RESUMES ||--o| JOB_TARGETS : targets
  RESUMES |o--o{ AI_RUNS : tracks
```

PostgreSQL stores original bytes and extracted text in the private resume database. Versions store ordered sections in JSONB with a composite primary key of resume ID and version number. The API checks the owner before accessing related rows. Resume deletion cascades into versions and job targets. AI reservations retain the owner and timing for quota enforcement with a 30-day cleanup path, and no longer reference a deleted resume.

The migration user must own the schema. Production should use a separate DML-only service role, encrypted backups, scheduled usage retention and a documented account-erasure policy.

See [independent tailoring projects](PROJECT_INCREMENT.md) for the project workflow, new data ownership and versioning rules, worker operations, and account erasure requirements.
