import { redirect } from 'next/navigation'
import { authClient } from '../../../lib/auth'
import Studio from './studio'
import './enhancer.css'

export default async function ResumeEnhancer() {
  const client = await authClient({ readOnly: true })
  if (!client) return <main className="enhancer">
    <header className="re-heading"><p className="eyebrow">Resume Enhancer</p><h1>Resume Enhancer</h1></header>
    <section className="re-panel" aria-label="Sample comparison">
      <p>Account access is unavailable in this environment. Explore the fictional walkthrough without uploading a document.</p>
      <a className="button" href="/demo">Explore the sample walkthrough</a>
    </section>
  </main>
  const { data } = await client.auth.getUser()
  if (!data.user) redirect('/login')
  return <main className="enhancer">
    <header className="re-heading"><p className="eyebrow">Resume Enhancer</p><h1>Resume Enhancer</h1>
      <p>Select a saved resume or import a document, confirm its contents and add the full job description.</p>
    </header>
    <p><a href="/dashboard/resume-enhancer/studio">Open Resume Studio</a> to edit and save source versions.</p>
    <Studio intake />
  </main>
}
