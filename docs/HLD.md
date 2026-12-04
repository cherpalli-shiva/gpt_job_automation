# High-level architecture

```mermaid
flowchart LR
  Browser --> Web[Next.js web and server gateway]
  Web --> Identity[Supabase Auth]
  Web --> Service[FastAPI Resume Enhancer]
  Service --> IdentityKeys[Issuer JWKS]
  Service --> Database[(Resume PostgreSQL database)]
  Service --> AI[Optional OpenAI provider]
```

The web shell owns the catalog, account session cookies and navigation. The gateway forwards access tokens, and FastAPI verifies issuer, audience, expiry and asymmetric signature before accessing tenant data. The resume database is owned by the Resume Enhancer service. No browser queries it directly.

Upload and version creation use transactions. Conflicting version writes fail with HTTP 409. Provider and storage failures surface independently from catalog availability. Deploy the web and resume service independently on a private service network. Introduce a durable queue and a private object store before large-scale processing.
