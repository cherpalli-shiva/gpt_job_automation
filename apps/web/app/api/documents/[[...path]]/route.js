import { authClient } from '../../../../lib/auth'

const maxBytes = 5 * 1024 * 1024

async function send(request, { params }) {
  const client = await authClient()
  if (!client) return Response.json({ detail: 'Account access is unavailable.' }, { status: 503 })
  const { data } = await client.auth.getSession()
  if (!data.session) return Response.json({ detail: 'Sign in to continue.' }, { status: 401 })
  const { path = [] } = await params
  if (path.some(part => !/^[a-zA-Z0-9-]+$/.test(part))) return new Response(null, { status: 404 })
  const origin = process.env.RESUME_SERVICE_URL ?? 'http://127.0.0.1:8010'
  const url = new URL(['/api/v1/resumes', ...path].join('/'), origin)
  url.search = new URL(request.url).search
  const headers = new Headers({ Authorization: `Bearer ${data.session.access_token}` })
  for (const name of ['content-type', 'x-resume-title']) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }
  const mutating = !['GET', 'HEAD'].includes(request.method)
  if (mutating && request.headers.get('origin') !== process.env.APP_ORIGIN) {
    return Response.json({ detail: 'Invalid request origin.' }, { status: 403 })
  }
  if (Number(request.headers.get('content-length')) > maxBytes) {
    return Response.json({ detail: 'Upload a document of up to 5 MiB.' }, { status: 413 })
  }
  try {
    const upstream = await fetch(url, {
      method: request.method, headers, body: mutating ? request.body : undefined,
      duplex: 'half', signal: AbortSignal.timeout(30_000),
    })
    const responseHeaders = new Headers({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' })
    for (const name of ['content-type', 'content-disposition']) {
      const value = upstream.headers.get(name)
      if (value) responseHeaders.set(name, value)
    }
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders })
  } catch {
    return Response.json({ detail: 'Document service is temporarily unavailable.' }, { status: 503 })
  }
}

export { send as GET, send as POST, send as DELETE }
