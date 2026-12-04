const maxBytes = 192 * 1024

export async function POST(request) {
  const origin = process.env.RESUME_SERVICE_URL ?? 'http://127.0.0.1:8010'
  const chunks = []
  let bytes = 0
  if (!request.body) return Response.json({ detail: 'Enter sample resume text.' }, { status: 400 })
  try {
    for await (const chunk of request.body) {
      bytes += chunk.length
      if (bytes > maxBytes) return Response.json({ detail: 'The sample is too large.' }, { status: 413 })
      chunks.push(chunk)
    }
    const response = await fetch(new URL('/match', origin), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: Buffer.concat(chunks),
      signal: AbortSignal.timeout(5000),
    })
    return new Response(response.body, {
      status: response.status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    })
  } catch {
    return Response.json({ detail: 'Resume matching is temporarily unavailable.' }, { status: 503 })
  }
}
