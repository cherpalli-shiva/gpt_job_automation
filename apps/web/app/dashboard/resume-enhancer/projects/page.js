import { redirect } from 'next/navigation'
import { authClient } from '../../../../lib/auth'
import Workspace from './workspace'
import '../enhancer.css'

export default async function Projects({ searchParams }) {
  const auth = await authClient({ readOnly: true })
  if (!auth || !(await auth.auth.getUser()).data.user) redirect('/login')
  const { resume, version, project, job } = await searchParams
  return <main className="enhancer">
    <header className="re-heading">
      <a href="/dashboard/resume-enhancer">← Resume Enhancer</a>
      <h1>Enhancement projects</h1>
      <p>Tailor a confirmed resume to a role, review the evidence for every change, and save a separate version when you’re ready.</p>
    </header>
    <Workspace resume={resume} version={Number(version)} projectId={project} jobId={job} />
  </main>
}
