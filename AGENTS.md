# Development

Use the current checkout. Keep each product service on its own feature branch and avoid unrelated changes. Run the commands in README.md and update docs/IMPLEMENTATION_STATUS.md when a phase changes. Use synthetic documents in tests. Never log resume bodies, access tokens or credentials. Keep original documents immutable and scope every resume query to the authenticated owner.

## ApplyRix interface standards

Read [the design system](docs/DESIGN_SYSTEM.md) before changing any customer, administrator or service interface. The owner's final blue-and-teal brand supersedes every earlier palette and the diamond mark. Use the shared header, workspace shell, wordmark, icons and controls. Put brand values in `apps/web/app/theme.css`; keep semantic success, warning and error separate from brand accents. Reuse the existing editor, preview and document export path. The customer’s exported resume has its own neutral document formatting.

The angular SVG is an approximation pending recovery of the original logo file. Record verified source provenance before replacing it. Validate affected routes with synthetic content at 375, 768, 1024 and 1440 pixels. Check focus, keyboard and pointer dismissal, error states and horizontal overflow. Run the existing regressions and capture screens for visual changes.
