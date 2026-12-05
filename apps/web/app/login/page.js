import { safeDestination, stagingAccessAllowed } from '../../lib/auth-routing'
import { redirect } from 'next/navigation'
import { authClient } from '../../lib/auth'
import AccountForm from '../auth/form'
import { pageMetadata } from '../../lib/public-metadata'

export const metadata = pageMetadata('/login', 'Sign In', 'Sign in to your ApplyRix career workspace.', { noindex: true })

export default async function Page({ searchParams }) {
  const { next, notice } = await searchParams
  const destination = safeDestination(next)
  const client = await authClient({ readOnly: true })
  const user = (await client?.auth.getUser())?.data.user
  if (user && stagingAccessAllowed(user.email)) redirect(destination)
  return <AccountForm googleEnabled={Boolean(client) && process.env.SUPABASE_GOOGLE_ENABLED === 'true'} mode="login" title="Sign in" destination={destination} notice={notice} />
}
