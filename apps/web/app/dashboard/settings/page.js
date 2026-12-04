import { redirect } from 'next/navigation'
import { authClient } from '../../../lib/auth'
import Profile from './profile'
import DeleteAccount from './delete-account'

export default async function Settings() {
  const client = await authClient({ readOnly: true })
  if (!client) return <main><h1>Settings</h1><p>Account access is unavailable.</p><a href="/dashboard">Workspace</a></main>
  const { data } = await client.auth.getUser()
  if (!data.user) redirect('/login')
  return <main><p><a href="/dashboard">Workspace</a></p><h1>Account settings</h1><p>{data.user.email}</p>
    <Profile displayName={data.user.user_metadata?.display_name ?? ''} />
    <DeleteAccount />
    <p><a href="/forgot-password">Reset password</a></p>
  </main>
}
