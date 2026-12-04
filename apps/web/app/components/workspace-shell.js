import { authClient } from '../../lib/auth'
import WorkspaceNav from './workspace-nav'

export default async function WorkspaceShell({ children }) {
  const auth = await authClient({ readOnly: true })
  const user = auth ? (await auth.auth.getUser()).data.user : null
  return <div className="workspace-shell"><WorkspaceNav signedIn={Boolean(user)} administrator={user?.app_metadata?.platform_role === 'administrator'} />{children}</div>
}
