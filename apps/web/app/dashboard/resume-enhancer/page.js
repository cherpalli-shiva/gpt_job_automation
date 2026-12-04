import { redirect } from 'next/navigation'
import { authClient } from '../../../lib/auth'
import Studio from './studio'
import './enhancer.css'

export default async function ResumeEnhancer() {
  const client = await authClient({ readOnly: true })
  if (!client) return <main className="enhancer">
    <header className="re-heading"><p className="eyebrow">Resume Enhancer</p><h1>Resume Studio</h1></header>
    <section className="re-panel" aria-label="Sample comparison">
      <p>Account access is unavailable in this environment. Try the comparison tool without uploading a document.</p>
      <a className="button" href="/dashboard/resume">Compare phrases with sample text</a>
    </section>
  </main>
  const { data } = await client.auth.getUser()
  if (!data.user) redirect('/login')
  return <main className="enhancer">
    <header className="re-heading"><p className="eyebrow">Resume Enhancer</p><h1>Resume Studio</h1>
      <p>Import a private copy, review the extracted sections, and save the version you want to tailor or download.</p>
    </header>
    <Studio />
  </main>
}
