# ApplyRix

A multi-service Next.js workspace with an independently run FastAPI Resume Enhancer. Use synthetic documents in development.

## Start locally

Requirements are Node.js 24, Python 3.12, Docker and Compose.

1. Copy `.env.example` to `.env`, set a local PostgreSQL password, then run `docker compose up -d --wait` from the repository root.
2. Export `DATABASE_URL` for the service using the Compose user and database `applyrix`, the selected local port, and a URL-encoded local password. The URL scheme is `postgresql+psycopg`.
3. Start the API:

   ```sh
   cd services/resume-enhancer
   python3 -m venv .venv
   .venv/bin/pip install -r requirements.txt
   .venv/bin/alembic upgrade head
   .venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8010
   ```

4. In another terminal start the web app:

   ```sh
   cd apps/web
   npm ci
   npm run dev -- --hostname 127.0.0.1 --port 3000
   ```

The local catalog is at `http://127.0.0.1:3000/services`. The sample comparison works without credentials at `/dashboard/resume`. OpenAPI is at `http://127.0.0.1:8010/docs`.

## Enable the authenticated workflow

Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `APP_ORIGIN` in `apps/web/.env.local`. Set `AUTH_ISSUER` on the API to the Supabase project URL followed by `/auth/v1`. Use asymmetric signing and an access-token audience of `authenticated`. Enable email verification and allow the exact `/auth/confirm` callback URL and its recovery variant in Supabase. Configure the provider's mail sender before asking users to register. Live provider verification is pending.

Resume Studio is at `/dashboard/resume-enhancer`. It supports local editing, history, original downloads, target roles, analysis, and PDF/DOCX exports when account and storage services are configured.

AI is disabled by default. See [AI architecture](docs/AI_ARCHITECTURE.md) before enabling it. No billing integration is active.

## Public website indexing

Leave `APPLYRIX_ALLOW_INDEXING` unset on local, staging, and preview deployments. By default pages emit `noindex, nofollow`, `/robots.txt` disallows all crawlers, and `/sitemap.xml` is empty. Canonical and social sharing tags are also omitted in this mode.

On the public production build only, set both server-side environment variables:

- `APPLYRIX_PUBLIC_ORIGIN`: the canonical HTTPS origin, for example `https://applyrix.example.com`. Use a public DNS name, no credentials, path (an optional trailing slash is fine), query, fragment, or non-default port. Missing or invalid input leaves indexing disabled and uses a local metadata fallback that is not advertised.
- `APPLYRIX_ALLOW_INDEXING=true`: exact lowercase value to opt in. Use the same settings for the build and runtime, since Next.js can prerender metadata and crawler routes. Rebuild when changing them. These settings are separate from `APP_ORIGIN`, which controls account callbacks.

In an indexable deployment, the sitemap lists public marketing pages marked for indexing and enabled public service pages. It excludes provisional, preview-only, auth, and workspace routes. Public server pages opt in with `pageMetadata('/path', 'Plain title', 'Description')` from `apps/web/lib/public-metadata.js`; pass `{ noindex: true }` for a non-indexable page and keep it out of the sitemap. The helper adds `| ApplyRix` to the title. The root layout defaults other pages to `noindex`.

## Test

With a disposable migrated database and `DATABASE_URL` set, run `.venv/bin/python -m pytest -q` from the API directory. From `apps/web`, run `npm run build`, `npx playwright install chromium`, then `npx playwright test`. Set `CHROMIUM_PATH` to use a compatible installed Chromium.

See [implementation status](docs/IMPLEMENTATION_STATUS.md), [deployment notes](docs/DEPLOYMENT.md) and the [service integration guide](docs/SERVICE_INTEGRATION_GUIDE.md).

To test the authenticated browser workflow using the loopback identity and AI fixtures, run `npx playwright test -c playwright.auth.config.js` from `apps/web` with a disposable migrated test database. This exercises the actual Studio, API and PostgreSQL. It makes no external identity or AI requests.

## Independent enhancement projects

From a saved Studio resume, choose **Tailor this saved version for a job**, review the source, confirm the version and name the project. Access saved projects at `/dashboard/resume-enhancer/projects`. A project keeps its own target, responses, change decisions and downloadable versions.

After applying migrations, run the processing worker in a third terminal with the same database configuration as the API:

```sh
cd services/resume-enhancer
.venv/bin/python -m project_jobs
```

Immediate **Generate supported changes** runs local rules. The background processing panel can queue the same operation. **Regenerate with configured OpenAI model** uses a separate, credential-gated worker operation. See [project delivery notes](docs/PROJECT_INCREMENT.md) for scope, endpoints, verification and rollout requirements.
