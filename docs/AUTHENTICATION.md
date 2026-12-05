# ApplyRix authentication

`/signup`, `/login`, `/verify-email`, `/forgot-password` and `/reset-password` use Supabase Auth. The web server exchanges Google authorization codes via PKCE at `/auth/callback`. Email links terminate at `/auth/confirm`. Internal return destinations are limited to `/dashboard` and `/admin` routes, with authorization enforced at each destination. A confirmation opened in a different browser returns to the dashboard unless there is a valid return cookie in that browser.

Next.js keeps Supabase session tokens in HTTP-only, SameSite=Lax cookies, marked Secure for HTTPS. It keeps Google provider tokens out of the serialized session. ApplyRix delegates eligible verified-email identity linking to Supabase and keys application data by the verified Supabase subject. It never links application data by email. Migration `0012` adds `account_profiles`. The first successful login or verification initializes one profile per subject and makes the existing Resume Enhancer entitlement available. Older browser sessions initialize their profile when they next sign in. Passwords and provider credentials stay with Supabase. The Candidate Profile remains the separate resume-evidence record.

## Configure staging

1. Open [Supabase Auth Providers](https://supabase.com/dashboard/project/ynyeihriftwanjkgsniw/auth/providers). Confirm the project is isolated to staging and enable Email and Confirm email. Keep anonymous access and unused social providers disabled. Set your password policy and rate limits under [Auth settings](https://supabase.com/dashboard/project/ynyeihriftwanjkgsniw/auth/rate-limits). Configure an authorized sender in [SMTP settings](https://supabase.com/dashboard/project/ynyeihriftwanjkgsniw/auth/smtp) and verify that staging invitations, confirmation and recovery arrive at approved test addresses. Supabase's default mail service has recipient and quota restrictions.
2. In [URL Configuration](https://supabase.com/dashboard/project/ynyeihriftwanjkgsniw/auth/url-configuration), set Site URL to the approved stable HTTPS frontend origin. For an initial local OAuth test use `http://localhost:3000`, with Next.js listening there and the same `APP_ORIGIN`. In Redirect URLs add only the exact values for your environment, for example `http://localhost:3000/auth/callback`, `http://localhost:3000/auth/confirm`, and `http://localhost:3000/auth/confirm?flow=recovery`. Replace the origin with the stable HTTPS origin when it is ready. Use separate Supabase projects and restrict redirects per environment.
3. In [Email Templates](https://supabase.com/dashboard/project/ynyeihriftwanjkgsniw/auth/templates), link the Confirm signup template to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup`. Link the Reset password template to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`. Use `&amp;` in the HTML `href` attribute. Keep the template links on the application origin so Next.js can establish its session. Disable mail redirect tracking for these links and redact callback query strings in proxy logs.
4. Open [Google Auth Platform Branding](https://console.cloud.google.com/auth/branding?project=applyrix-516800) in project `applyrix-516800` and set the app name to ApplyRix with approved support and developer contacts. In [Audience](https://console.cloud.google.com/auth/audience?project=applyrix-516800) select External, leave the app in Testing, and add only the intended test accounts. Under [Data Access](https://console.cloud.google.com/auth/scopes?project=applyrix-516800) use `openid`, `email`, and `profile` only.
5. In [Google OAuth Clients](https://console.cloud.google.com/auth/clients?project=applyrix-516800), create a **Web application** client. Set its authorized redirect URI to **`https://ynyeihriftwanjkgsniw.supabase.co/auth/v1/callback`**. The browser redirects through Supabase, so this server-side flow does not require a JavaScript origin. If the console or a future explicitly authorized browser integration needs one, register the exact frontend origin. Paste the generated Client ID and Client Secret directly into the Google provider in the Supabase dashboard. Leave skip nonce checks disabled. Keep both values out of Git; never paste secrets into chat or application URLs.

## Runtime configuration

| Setting | Value or source |
| --- | --- |
| `APP_ORIGIN` | Exact frontend origin used in URL Configuration |
| `SUPABASE_URL` | `https://ynyeihriftwanjkgsniw.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | Copy from [Supabase API Keys](https://supabase.com/dashboard/project/ynyeihriftwanjkgsniw/settings/api-keys) into Next.js server configuration |
| `SUPABASE_GOOGLE_ENABLED` | Leave `false` until Google is configured in Supabase, then set `true` for that environment |
| `AUTH_ISSUER` | `https://ynyeihriftwanjkgsniw.supabase.co/auth/v1` for API and worker |
| `AUTH_AUDIENCE` | `authenticated` |
| `RESUME_SERVICE_URL` | Internal ApplyRix API origin accessible from Next.js |
| `DATABASE_URL` | Private PostgreSQL connection per role as described in [deployment](DEPLOYMENT.md) |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional privileged key for the backend erasure worker only, set in its secret store |

Apply `python -m alembic upgrade head` using the migration role. Confirm `GET /readyz`, then test confirmed signup, invalid and used links, recovery, repeated Google sign-ins to the same account, and eligible verified email linking with authorized synthetic accounts. Where operators enable account erasure, verify local cleanup and eventual deletion of the Auth user in staging. Erasure currently requires recent password authentication, so Google-only accounts need to set a password through verified recovery first. Review the terms and privacy copy with the product owner before production. The project endpoint advertises asymmetric signing keys. That observation alone does not verify any hosted provider, SMTP or linking configuration.

## Verify with synthetic accounts

Run `npx playwright test -c playwright.auth.config.js` from `apps/web` after building Next.js and providing an isolated migrated `APPLYRIX_BROWSER_DATABASE_URL` and running worker. This suite uses a simulated Google broker. For the local GoTrue and Mailpit flow, run `npx playwright test -c playwright.auth-mail.config.js` with `APPLYRIX_TEST_AUTH_ORIGIN` and `APPLYRIX_TEST_MAIL_ORIGIN` pointing at the local web app and Mailpit. Enable the test sender and set the local Auth mail interval to one second so the fixture can exercise resend. Never use a real mailbox or production project for these fixtures.

## Verify hosted authentication

Complete the [staging database setup](DEPLOYMENT.md#supabase-staging-database) first. On the laptop, place the public settings from the table and `SUPABASE_PUBLISHABLE_KEY` in the ignored `apps/web/.env.local`, use `APP_ORIGIN=http://localhost:3000`, and set `RESUME_SERVICE_URL=http://127.0.0.1:8010`. Set `SUPABASE_GOOGLE_ENABLED=true` and use `npm run dev -- --hostname localhost --port 3000` with the API and worker running. With `APP_ENV=staging`, configure the same tester email list on the web and API. Cloud localhost belongs to the Cloud machine. For a separate Cloud test, approve its exact HTTPS staging origin and allowlist the three corresponding redirect URLs. The email template `SiteURL` must point to the same staging origin used for mail testing.

Use two approved test identities. Complete Google sign-up, sign out, and sign back in with the same Google identity. Verify the first workspace is empty and the same profile and synthetic project survive sign-out. With a separate email/password identity, verify that confirmation and recovery reach its inbox from the approved sender, that a previously used link fails, and that the reset password works. Check the signed-out dashboard redirect and that the second identity can neither list nor open the first identity's synthetic resume. An OAuth redirect to Google verifies initiation only; the account chooser, callback session, profile write, and real email delivery require the corresponding live tests.

## Render redirects and verification

Copy the assigned HTTPS web origin from the `applyrix-staging-web` dashboard. Use it as both Render `APP_ORIGIN` and Supabase **Authentication → URL Configuration → Site URL**. In the Redirect URLs list, append each of these exact paths to that origin:

| Flow | Path |
| --- | --- |
| OAuth application callback | `/auth/callback` |
| Email confirmation and verification token callback | `/auth/confirm` |
| Password recovery redirect | `/auth/confirm?flow=recovery` |

Keep the existing Google OAuth authorized redirect URI `https://ynyeihriftwanjkgsniw.supabase.co/auth/v1/callback`. The Supabase templates continue to use `{{ .SiteURL }}` with `token_hash` and `type=signup` or `type=recovery`. In Google Auth Platform Testing, add the approved Google identity as a test user. Add the test addresses to `APPLYRIX_STAGING_ALLOWED_EMAILS` on both Render services. The application rejects a signed-in identity outside this list, including API calls made with a valid Supabase token. Verify registration and delivery with an approved staging mailbox and use only synthetic documents for signed-in fixture tests. [Supabase URL Configuration](https://supabase.com/dashboard/project/ynyeihriftwanjkgsniw/auth/url-configuration)
