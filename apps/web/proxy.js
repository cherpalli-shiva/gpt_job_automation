import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import { accountLink, authCookie, authOrigin } from './lib/auth-routing'

export async function proxy(request) {
  let response = NextResponse.next({ request })
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = process.env
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) return response
  const client = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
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
  })
  const { data } = await client.auth.getClaims()
  if (!data?.claims && request.nextUrl.pathname !== '/dashboard/resume') {
    const redirect = NextResponse.redirect(new URL(
      accountLink('/login', request.nextUrl.pathname + request.nextUrl.search), authOrigin() || request.url,
    ))
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie)
    response = redirect
  }
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}

export const config = { matcher: ['/dashboard/:path*', '/admin/:path*'] }
