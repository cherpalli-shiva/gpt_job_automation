import { redirect } from 'next/navigation'
import { authClient } from '../../../lib/auth'
import Profile from './profile'
import DeleteAccount from './delete-account'

export default async function Settings() {
  const client = await authClient({ readOnly: true })
  if (!client) return <main><h1>Settings</h1><p>Account access is unavailable.</p><a href="/dashboard">Workspace</a></main>
  const { data } = await client.auth.getUser()
  if (!data.user) redirect('/login')
  return <main><p><a href="/dashboard">Workspace</a></p><h1>Account settings</h1>
    <div className="settings-panels">
      <section className="account-panel" aria-labelledby="profile-heading">
        <h2 id="profile-heading">Profile</h2><p>{data.user.email}</p>
        <Profile displayName={data.user.user_metadata?.display_name ?? data.user.user_metadata?.full_name ?? ''} />
      </section>
      <section className="account-panel" aria-labelledby="account-access-heading">
        <h2 id="account-access-heading">Account access</h2>
        <p><a href="/forgot-password">Reset password</a></p>
        <DeleteAccount />
      </section>
    </div>
  </main>
}
