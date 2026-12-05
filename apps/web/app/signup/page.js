import { safeDestination, stagingAccessAllowed } from '../../lib/auth-routing'
import { redirect } from 'next/navigation'
import { authClient } from '../../lib/auth'
import AccountForm from '../auth/form'
import { pageMetadata } from '../../lib/public-metadata'

export const metadata = pageMetadata('/signup', 'Create an Account', 'Create an ApplyRix account and verify your email.', { noindex: true })

export default async function Page({ searchParams }) {
  const { next, notice } = await searchParams
  const destination = safeDestination(next)
  const client = await authClient({ readOnly: true })
  const user = (await client?.auth.getUser())?.data.user
  if (user && stagingAccessAllowed(user.email)) redirect(destination)
  return <AccountForm googleEnabled={Boolean(client) && process.env.SUPABASE_GOOGLE_ENABLED === 'true'} mode="signup" title="Create account" destination={destination} notice={notice} />
}
