# Add a service

1. Branch from the shared platform baseline with `feature/<service-slug>`.
2. Define the service ID, slug, category, status, route, plan and feature flag in `apps/web/lib/services.js`.
3. Add the service's dashboard route and a server gateway for its versioned API. Preserve centralized sign-in and pass the authenticated access token.
4. Validate the token in the service and authorize every object. Own its database schema, migrations and service credentials.
5. Add unit, API and browser checks and document deploy and rollback requirements. Enable the flag only when availability and entitlement requirements are enforced.
