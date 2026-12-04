# Decisions

- Keep the existing Next.js and FastAPI stack. No accessible legacy checkout justified a migration.
- Use Supabase Auth as the integration boundary. The API verifies asymmetric tokens separately from the web app.
- Keep bounded original bytes in PostgreSQL initially to make upload and version creation atomic. Object storage remains a launch-scale change.
- Lock resume writes by document and compare base versions to prevent silent overwrite.
- Constrain AI to evidence ordering for this increment. Broader rewriting requires a separate factual verification path.
