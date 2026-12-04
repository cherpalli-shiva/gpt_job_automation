import { NextResponse } from 'next/server'
import { authClient } from '../../../lib/auth'

export async function GET(request) {
  const client = await authClient()
  const origin = process.env.APP_ORIGIN
  if (!client || !origin) return new Response('Account verification is unavailable.', { status: 503 })
  const params = new URL(request.url).searchParams
  const code = params.get('code')
  const tokenHash = params.get('token_hash')
  const type = params.get('type')
  const recovery = params.get('flow') === 'recovery' || type === 'recovery'
  if (tokenHash && ['email', 'signup', 'recovery'].includes(type)) {
    const { error } = await client.auth.verifyOtp({ token_hash: tokenHash, type })
    if (!error) return NextResponse.redirect(new URL(recovery ? '/reset-password' : '/dashboard', origin))
  } else if (code) {
    const { error } = await client.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL(recovery ? '/reset-password' : '/dashboard', origin))
  }
  return NextResponse.redirect(new URL('/login', origin))
}
