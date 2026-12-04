import { redirect } from 'next/navigation'
import { authClient } from '../../../../lib/auth'
import Workspace from './workspace'

export default async function Projects({ searchParams }) {
  const auth = await authClient({ readOnly: true })
  if (!auth || !(await auth.auth.getUser()).data.user) redirect('/login')
  const { resume, version, project } = await searchParams
  return <main><a href="/dashboard/resume-enhancer">← Resume Studio</a>
    <h1>Enhancement projects</h1>
    <Workspace resume={resume} version={Number(version)} projectId={project} />
  </main>
}
