# ApplyRix design system

## Reference provenance

The product owner supplied the V2 palette, Inter and component radius ranges. These values are the provisional theme. The supplied conceptual layouts guide the public feature comparison, service cards, workspace navigation and two-pane Studio. The earlier deployed site is offline. The Windows folders were unavailable in Cloud, and the supplied Figma file could not be retrieved (proxy HTTP 403).

The discovery pass enumerated 44 owner repositories, 60 reachable branch heads and 523 commits. It searched tracked filenames, commit messages and changes to common frontend and documentation formats for ApplyRix name variants. Matches led back to this platform. The historical jobpilot foundation contains backend code and a frontend README. The repositories named resume_enhancer and job_automation had no commits. Unpushed Windows files, unreachable revisions and artwork with unrelated names remain outside that evidence.

Commit 12cc19e introduced the current shell with a text wordmark, diamond glyph, system font and an indigo action color. No independently verified original logo, icon family, gradient, shadow spec, error red or secondary brand color was recovered. Retain that wordmark until a verified asset becomes available.

## Theme

`apps/web/app/theme.css` is the source of website tokens. Form controls and links inherit their values through `styles.css`.

| Token | V2 value | Application |
| --- | --- | --- |
| primary | #6558F5 | Brand mark, primary actions, links and focus |
| ink | #192039 | Headings and primary text |
| muted | #72809A | Base for secondary text and control borders |
| canvas | #F5F7FB | Page background and original comparison surface |
| surface | #FFFFFF | Forms, cards and navigation |
| border | #E4E8F1 | Panel outlines and separators |
| success | #18845A | Proposed version tint |
| warning | #9F641A | Attention and error accents with explanatory text |

White text over primary measures 4.92:1. The raw muted color measures 3.98:1 on white. Use the derived secondary text token (70% muted mixed with ink) for readable body copy. Action hover mixes primary with ink. Selected and proposed surfaces use light tints. Pair state colors with visible labels, outlines or the current-step marker. Reserve low-contrast border for panel divisions. Form inputs use the stronger control border. Keep surfaces flat.

## Type, spacing and controls

Inter Variable is bundled locally via the pinned Fontsource package and loaded through the root layout. System UI and sans-serif provide fallbacks. Base text is 1rem with 1.5 line height. Control and navigation labels use .875rem/600. Form labels use 650, the wordmark 1.25rem/800 and the existing eyebrow .78rem/750. Hero headings scale from 2.4rem to 4.6rem and interior page headings from 2rem to 3rem. The spacing scale covers .5, .75, 1, 1.25 and 2rem. Cards use 16px corners, and inputs and buttons use 10px corners.

Use native labels, checked states, disclosure elements and button semantics. Primary actions are solid. Secondary inline actions use underlined text. Preserve the visible focus outline and accessible names. Display actions only when their destination or operation exists. Use role=status for progress and completion and role=alert for errors. Keep empty states actionable and avoid invented usage counts.

## Layout and components

The root header owns the wordmark and public navigation. Both administrator and customer layouts use the shared workspace shell. The 1120px container has fluid side gutters. Workspace navigation sits in a 12rem rail and collapses at 800px into a keyboard-operable menu. Escape restores focus to its toggle. An outside pointer press dismisses it. The marketing hero stacks at 680px. The Studio and comparison use two columns when two 310px panels fit, then stack in reading order.

Project steps show the persisted server state with aria-current. Review inputs, evidence, original/proposed wording and history use the same controls and surfaces. Exports remain independent of the website theme and follow the document templates in the resume service.

## Integrating another service

1. Register the service metadata in the existing web registry and link its workspace route.
2. Place its customer routes below the dashboard layout. Use the root header and the shared workspace shell. Add a navigation destination only when the route is available.
3. Use the existing form, card, action, feedback and side-by-side layout classes. Extend the shared theme for new verified brand semantics.
4. Exercise the main workflow and keyboard paths at all four reference widths. Verify the page with long content, an empty response and a recoverable error.
5. When original assets are recovered, record their provenance here, replace the shared tokens or wordmark, and repeat the visual sweep. Keep proprietary or customer material out of public fixtures.
