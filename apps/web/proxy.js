import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import { accountLink, authCookie, authOrigin, stagingAccessAllowed } from './lib/auth-routing'

export async function proxy(request) {
  let response = NextResponse.next({ request })
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env
  const staging = process.env.APP_ENV === 'staging'
  const configured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY)
  if (!configured && !staging) return response
  const client = configured ? createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      encode: 'tokens-only',
      getAll: () => request.cookies.getAll(),
      setAll(values, headers) {
        for (const { name, value } of values) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of values) {
          response.cookies.set(name, value, authCookie(options))
        }
        for (const [name, value] of Object.entries(headers ?? {})) response.headers.set(name, value)
      },
    },
  }) : null
  const claims = (await client?.auth.getClaims())?.data?.claims
  const denied = claims && !stagingAccessAllowed(claims.email)
  const guestSample = !staging && request.nextUrl.pathname === '/dashboard/resume'
  if ((!claims || denied) && !guestSample) {
    const redirect = NextResponse.redirect(new URL(
      accountLink('/login', request.nextUrl.pathname + request.nextUrl.search, denied ? 'staging-access' : undefined),
      authOrigin() || request.url,
    ))
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie)
    response = redirect
  }
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}

export const config = { matcher: ['/dashboard/:path*', '/admin/:path*'] }
