# Deployment and recovery

Build the web app with npm ci and npm run build. Install pinned API requirements into Python 3.12 and apply Alembic migrations before starting the API. Run PostgreSQL privately. Expose only the web app with TLS. Use distinct database migration and runtime roles, configured secrets, request rate limits and an external health monitor.

Back up PostgreSQL before migrations and test restoration in an isolated database. Roll back application binaries only where they are compatible with the current schema. For an incompatible database rollback, restore a verified backup to a new database and validate it before switching traffic. Automatic downgrade is deliberately blocked for migrations that could lose data.

No public environment is provisioned. Validate mail verification and password recovery, retention, storage isolation, real AI usage and backup restoration before launch.

See [independent tailoring projects](PROJECT_INCREMENT.md) for the project workflow, new data ownership and versioning rules, worker operations, and account erasure requirements.
