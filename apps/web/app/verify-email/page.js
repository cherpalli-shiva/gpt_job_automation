import AccountForm from '../auth/form'
import { safeDestination } from '../../lib/auth-routing'
import { pageMetadata } from '../../lib/public-metadata'

export const metadata = pageMetadata('/verify-email', 'Verify your email', 'Verify your ApplyRix email address.', { noindex: true })

export default async function Page({ searchParams }) {
  const { next, notice } = await searchParams
  return <AccountForm mode="resend" title="Verify your email" destination={safeDestination(next)} notice={notice} />
}
