import { NextResponse } from 'next/server'
import { authClient } from '../../lib/auth'
import { accountLink, authOrigin, stagingAccessAllowed } from '../../lib/auth-routing'
import { allowPasswordReset, consumeDestination, initializeAccount } from '../../lib/account-session'

export async function completeAuthentication(request, kind) {
  const client = await authClient()
  const origin = authOrigin()
  if (!client || !origin) return new Response('Account access is unavailable.', {
    status: 503, headers: { 'Cache-Control': 'private, no-store' },
  })
  const params = new URL(request.url).searchParams
  const next = await consumeDestination()
  const code = params.get('code')
  const flowId = params.get('sb_flow_id')
  const tokenHash = params.get('token_hash')
  const type = params.get('type')
  const recovery = kind === 'email' && (type === 'recovery' || (!tokenHash && params.get('flow') === 'recovery'))
  function leave(path) {
    const response = NextResponse.redirect(new URL(path, origin))
    response.headers.set('Cache-Control', 'private, no-store')
    response.headers.set('Referrer-Policy', 'no-referrer')
    return response
  }
  const failure = kind === 'google' ? accountLink('/login', next, 'google-failed')
    : accountLink(recovery ? '/forgot-password' : '/verify-email', next, 'link-invalid')
  if (params.has('error') || params.has('error_code') || (!code && !tokenHash)
      || (tokenHash && (code || kind === 'google'))) return leave(failure)
  try {
    const result = kind === 'email' && tokenHash && ['email', 'signup', 'recovery'].includes(type)
      ? await client.auth.verifyOtp({ token_hash: tokenHash, type })
      : code ? await client.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined) : null
    if (result?.error || !result?.data.session) return leave(failure)
    if (!stagingAccessAllowed(result.data.user?.email)) {
      await client.auth.signOut({ scope: 'local' })
      return leave(accountLink('/login', next, 'staging-access'))
    }
    if (!tokenHash && recovery !== (result.data.redirectType === 'recovery')) {
      await client.auth.signOut({ scope: 'local' })
      return leave(failure)
    }
    if (recovery) {
      await allowPasswordReset(result.data.session)
      return leave(accountLink('/reset-password', next))
    }
    if (await initializeAccount(result.data.session)) return leave(next)
    await client.auth.signOut({ scope: 'local' })
    return leave(accountLink('/login', next, 'account-unavailable'))
  } catch {
    return leave(failure)
  }
}
