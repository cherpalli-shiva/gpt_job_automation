export const dynamic = 'force-dynamic'

export function GET() {
  const commit = process.env.RENDER_GIT_COMMIT
  return Response.json({ commit: /^[0-9a-f]{40}$/i.test(commit ?? '') ? commit : null }, {
    headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  })
}
