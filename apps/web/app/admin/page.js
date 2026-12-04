import { notFound, redirect } from 'next/navigation'
import { authClient } from '../../lib/auth'

const labels = {
  documents: 'Stored resumes', original_bytes: 'Original storage in bytes',
  runs: 'AI requests in the last 24 hours', failed_runs: 'Failed AI requests in the last 24 hours',
  input_tokens: 'Input tokens in the last 24 hours', output_tokens: 'Output tokens in the last 24 hours',
}

export default async function Admin() {
  const client = await authClient({ readOnly: true })
  if (!client) notFound()
  const { data } = await client.auth.getClaims()
  if (!data?.claims) redirect('/login')
  if (data.claims.app_metadata?.platform_role !== 'administrator') notFound()
  const { data: session } = await client.auth.getSession()
  if (!session.session) redirect('/login')
  const origin = process.env.RESUME_SERVICE_URL ?? 'http://127.0.0.1:8010'
  const response = await fetch(new URL('/api/v1/admin/metrics', origin), {
    headers: { Authorization: `Bearer ${session.session.access_token}` },
    cache: 'no-store', signal: AbortSignal.timeout(5000),
  }).catch(() => null)
  const metrics = response?.ok ? await response.json() : null
  return <main><p><a href="/dashboard">Workspace</a></p><h1>Service operations</h1>
    {metrics ? <dl className="cards">{Object.entries(labels).map(([key, label]) =>
      <article key={key}><dt>{label}</dt><dd>{metrics[key]}</dd></article>)}</dl> : <p>Service metrics are unavailable.</p>}
  </main>
}
