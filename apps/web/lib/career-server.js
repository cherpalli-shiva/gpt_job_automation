import 'server-only'
import { authClient } from './auth'

export async function careerQuery(path) {
  const client = await authClient({ readOnly: true })
  const session = (await client?.auth.getSession())?.data.session
  if (!session) return null
  const origin = process.env.RESUME_SERVICE_URL ?? 'http://127.0.0.1:8010'
  const response = await fetch(new URL('/api/v1/career-profile' + path, origin), {
    headers: { Authorization: 'Bearer ' + session.access_token },
    cache: 'no-store',
    signal: AbortSignal.timeout(process.env.RENDER === 'true' ? 75_000 : 8000),
  }).catch(() => null)
  return response?.ok ? response.json().catch(() => null) : null
}
