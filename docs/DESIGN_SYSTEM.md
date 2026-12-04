# ApplyRix design system

## Reference provenance

The owner's Final Branding Correction (December 4, 2026) supersedes the earlier purple, dark-navy and mint treatment. Use the screenshot-derived values specified in that correction. The desktop and mobile concepts guide the layout and information hierarchy, not the colors.

The original logo source file was not available. The shared `Brand` and `BrandMark` components use a vector approximation of the owner's description: an angular blue-and-teal symbol, dark navy “Apply”, and teal “Rix”. Reuse these components in navigation, the footer and workspace surfaces. If the original asset is recovered, record its source and revision here before replacing the approximation.

## Theme

`apps/web/app/theme.css` is the source of website tokens. Form controls and links inherit their values through `styles.css`.

| Token | Final value | Application |
| --- | --- | --- |
| `primary` | `#136BE4` | Blue brand accent and gradient start |
| `primary-teal` | `#098EB6` | Teal brand accent and gradient end |
| `logo-accent` | `#0891B2` | Teal symbol fill |
| `secondary-blue` | `#0284C7` | Decorative blue accents |
| `ink` | `#0F172A` | Headings, primary text and “Apply” |
| `muted` | `#64748B` | Base for secondary text |
| `canvas` | `#F7F9FD` | Page, workspace and original comparison background |
| `mint-surface` | `#F1FBF9` | Subtle teal brand background |
| `surface` | `#FFFFFF` | Cards, fields, sidebar and navigation |
| `control-border` | `#CBD5E1` | Subtle control borders |
| `focus` | `#ADCAF7` | Soft focus ring, paired with a strong outline |
| `brand-gradient` | `linear-gradient(90deg, #136BE4 0%, #098EB6 100%)` | Primary actions and decorative progress |

The raw teal gradient endpoint is too light for regular white button text. The primary control uses the brand gradient with a dark overlay, with a deeper overlay on hover. Use `action`, `teal-text`, and `secondary-text` for readable foregrounds; use `control-edge` where the input outline must identify the control. Use subtle shared shadows for cards and raised menus. Keep success green, warning amber, and error red, each with a matching light background and explicit labels. Brand teal does not indicate success on its own.

## Type, spacing and controls

Inter Variable is bundled locally via the pinned Fontsource package and loaded through the root layout. System UI and sans-serif provide fallbacks. Base text is 1rem with 1.5 line height. Control and navigation labels use .875rem/600. Form labels use 650, the wordmark 1.25rem/800 and the existing eyebrow .78rem/750. Hero headings scale from 2.4rem to 4.6rem and interior page headings from 2rem to 3rem. The spacing scale covers .5, .75, 1, 1.25 and 2rem. Cards use 16px corners, and inputs and buttons use 10px corners.

Use native labels, checked states, disclosure elements and button semantics. Primary actions use the shared gradient. Secondary inline actions use underlined text. Use the shared stroke icons alongside visible labels and retain keyboard focus and accessible names. Display actions only when their destination or operation exists. Use `role=status` for progress and completion and `role=alert` for errors. Keep empty states actionable and avoid invented usage counts.

## Layout and components

The public header and footer use the shared wordmark. Both administrator and customer layouts use the shared workspace shell. The 1120px container has fluid side gutters. The white workspace rail collapses at 800px into a keyboard-operable menu. Escape restores focus to its toggle; an outside pointer press dismisses it. The marketing hero stacks at 850px. The Studio and comparison use two columns when space permits, then stack in reading order.

Project steps show the persisted server state with aria-current. Review inputs, evidence, original/proposed wording and history use the same controls and surfaces. Exports remain independent of the website theme and follow the document templates in the resume service.

## Public website and campaigns

Public pages use `marketing.css` for sections, headings, gutters, actions and motion. Start a differentiated feature or campaign page with `MarketingHeading` and `MarketingBand`, use the verified product content in `marketing-content.js`, and reuse the service catalog, workflow, comparison, or conversion sections only where they help explain the page’s specific goal. Keep account and workspace access separate from public demonstrations. All screenshots and product demonstrations use fictional content. Demo scores and document downloads are generated offline from the same fixture with the Resume Enhancer `document-alignment-v1` report and existing document renderer. After editing `apps/web/lib/resume-demo.json`, run `services/resume-enhancer/.venv/bin/python apps/web/scripts/generate-resume-demo.py <backend-checkout>/services/resume-enhancer` from the repository root and commit the regenerated fixtures. The public website serves static assets and does not send sample data to a scoring API.

Use the shared `Motion` boundary and `data-mk-reveal`/`data-mk-stagger` hooks for short one-time entrances. Motion uses opacity and transforms, avoids hiding initial content, and is off in reduced-motion mode. Use semantic controls for interactive demonstrations, and keep late-loaded content from pushing primary actions out of position. Check public pages at 375, 390, 430, 768, 1024, 1440 and 1920 pixels; also test keyboard navigation and a small touch screen. Run `npx playwright test -c playwright.mobile.config.js` from `apps/web` after a production build to verify WebKit at 375, 390 and 430 pixels with standard and enlarged text.

See the README for production-only indexing and canonical configuration. Do not promise plan prices, paid entitlements, hiring outcomes, policy terms, or support channels that have not been approved.

## Integrating another service

1. Register the service metadata in the existing web registry and link its workspace route.
2. Place its customer routes below the dashboard layout. Use the root header and the shared workspace shell. Add a navigation destination only when the route is available.
3. Use the existing form, card, action, feedback and side-by-side layout classes. Extend the shared theme for new verified brand semantics.
4. Exercise the main workflow and keyboard paths at all four reference widths. Verify the page with long content, an empty response and a recoverable error.
5. When original assets are recovered, record their provenance here, replace the shared tokens or wordmark, and repeat the visual sweep. Keep proprietary or customer material out of public fixtures.
