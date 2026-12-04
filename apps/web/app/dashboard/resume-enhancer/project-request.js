export async function projectRequest(path, method = 'GET', data) {
  const response = await fetch('/api/projects' + path, {
    method, cache: 'no-store', headers: { 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined,
  })
  if (response.status === 204) return
  const value = await response.json().catch(() => undefined)
  if (!response.ok || value === undefined) throw new Error(typeof value?.detail === 'string' ? value.detail : 'Project request failed.')
  return value
}
