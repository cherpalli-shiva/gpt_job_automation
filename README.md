# ApplyRix

Shared platform for independent career services. The initial web shell includes a public catalog and a workspace.

Run from the repository root with Node.js 24:

```sh
cd apps/web
npm ci
npm run dev -- --port 3000
```

The public site is at `/` and the workspace is at `/dashboard`. Run `npm run build` for a production build. See [architecture](docs/architecture.md) and [product scope](docs/product.md).

## Resume Enhancer development

In a second terminal, start the local comparison service with Python 3.12:

```sh
cd services/resume-enhancer
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8010
```

Open `/dashboard/resume` through the web app. The form checks user-selected phrases against pasted text and returns the matching line. This development workflow is stateless and uses no external AI provider. Use sample data until authentication and private storage are implemented.
