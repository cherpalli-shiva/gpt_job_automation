# Development

Use the current checkout. Keep each product service on its own feature branch and avoid unrelated changes. Run the commands in README.md and update docs/IMPLEMENTATION_STATUS.md when a phase changes. Use synthetic documents in tests. Never log resume bodies, access tokens or credentials. Keep original documents immutable and scope every resume query to the authenticated owner.

## ApplyRix interface standards

Read [the design system](docs/DESIGN_SYSTEM.md) before changing any customer, administrator or service interface. Use the shared header, workspace shell and controls. Put brand values in `apps/web/app/theme.css`. Keep the same theme across services, authentication, feedback and empty states. Reuse the existing editor, preview and document export path. The customer’s exported resume has its own neutral document formatting.

The owner-approved V2 tokens remain provisional until an original source can be verified. Record the repository, revision and asset before replacing them. Validate affected routes with synthetic content at 375, 768, 1024 and 1440 pixels. Check focus, keyboard and pointer dismissal, error states and horizontal overflow. Run the existing regressions and capture screens for visual changes.
