export async function POST(request) {
  const origin = process.env.RESUME_SERVICE_URL ?? 'http://127.0.0.1:8010'
  try {
    const response = await fetch(new URL('/match', origin), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: await request.text(),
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
