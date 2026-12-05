import { createHash } from 'node:crypto'
import { cookies } from 'next/headers'
import { authCookie, destinationCookie, recoveryCookie, safeDestination } from './auth-routing'

export async function rememberDestination(next) {
  (await cookies()).set(destinationCookie, safeDestination(next), authCookie({ maxAge: 1800 }))
}

export async function consumeDestination() {
  const jar = await cookies()
  const next = safeDestination(jar.get(destinationCookie)?.value)
  jar.delete(destinationCookie)
  return next
}

function tokenFingerprint(token) {
  return createHash('sha256').update(token).digest('hex')
}

export async function allowPasswordReset(session) {
  (await cookies()).set(recoveryCookie, tokenFingerprint(session.access_token), authCookie({ maxAge: 600 }))
}

export async function hasRecoverySession(session) {
  const cookie = (await cookies()).get(recoveryCookie)?.value
  return Boolean(session?.access_token && cookie === tokenFingerprint(session.access_token))
}

export async function initializeAccount(session) {
  if (!session?.access_token) return false
  const origin = process.env.RESUME_SERVICE_URL ?? 'http://127.0.0.1:8010'
  const response = await fetch(new URL('/api/v1/account/profile', origin), {
    method: 'POST', headers: { Authorization: 'Bearer ' + session.access_token },
    cache: 'no-store', signal: AbortSignal.timeout(process.env.RENDER === 'true' ? 75_000 : 8000),
  }).catch(() => null)
  return Boolean(response?.ok)
}
