# ApplyRix

Shared platform for independent career services. The initial web shell includes a public catalog and a workspace.

Run from the repository root with Node.js 24:

```sh
cd apps/web
npm ci
npm run dev -- --port 3000
```

The public site is at `/` and the workspace is at `/dashboard`. Run `npm run build` for a production build. See [architecture](docs/architecture.md) and [product scope](docs/product.md).
