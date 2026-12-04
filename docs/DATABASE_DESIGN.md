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

0009 adds nullable immutable report JSONB to project_versions and per-million-token USD rate snapshots to ai_runs. Documents saved by earlier code retain NULL reports. 0010 adds the owner-indexed usage_credits ledger with an erasure fence and a partial index for abandoned holds. Granted rows are positive. Reserved/spent/released rows represent negative call units. Reserved and spent rows reduce the granted balance. Released holds have no effect. Removing a resume leaves quota history intact. Account erasure removes the subject's ledger. Scores are derived for drafts and frozen with each approved project version. Database originals remain canonical during the [private storage migration preparation](PRIVATE_STORAGE_MIGRATION.md).
