import { authClient } from '../../lib/auth'
import { BrandMark } from './brand'
import WorkspaceNav from './workspace-nav'

export default async function WorkspaceShell({ children }) {
  const auth = await authClient({ readOnly: true })
  const user = auth ? (await auth.auth.getUser()).data.user : null
  return <>
    <div className="workspace-banner">
      <strong><BrandMark />{user ? 'Secure workspace' : 'ApplyRix workspace'}</strong>
      <span className="workspace-banner-copy">Career tools grounded in your own experience.</span>
      <a href="/">Return to ApplyRix home</a>
    </div>
    <div className="workspace-shell">
      <WorkspaceNav signedIn={Boolean(user)} administrator={user?.app_metadata?.platform_role === 'administrator'} />
      <div className="workspace-content">{children}</div>
    </div>
  </>
}
