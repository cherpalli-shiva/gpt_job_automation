import { safeDestination } from '../../lib/auth-routing'
import AccountForm from '../auth/form'
import { pageMetadata } from '../../lib/public-metadata'

export const metadata = pageMetadata('/forgot-password', 'Request a Password Reset', 'Request a link to reset your ApplyRix password.', { noindex: true })

export default async function Page({ searchParams }) {
  const { next, notice } = await searchParams
  const destination = safeDestination(next)
  return <AccountForm mode="forgot-password" title="Send reset link" destination={destination} notice={notice} />
}
