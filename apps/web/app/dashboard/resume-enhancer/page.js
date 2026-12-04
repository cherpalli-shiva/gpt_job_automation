import { redirect } from 'next/navigation'
import { authClient } from '../../../lib/auth'
import Studio from './studio'

export default async function ResumeEnhancer() {
  const client = await authClient({ readOnly: true })
  if (!client) return <main><h1>Resume Studio</h1><p>Account access is unavailable in this environment.</p><a href="/dashboard/resume">Compare phrases with sample text</a></main>
  const { data } = await client.auth.getUser()
  if (!data.user) redirect('/login')
  return <><header><a className="brand" href="/">◈ ApplyRix</a><nav><a href="/dashboard">Workspace</a></nav></header><main><h1>Resume Studio</h1><Studio /></main></>
}
