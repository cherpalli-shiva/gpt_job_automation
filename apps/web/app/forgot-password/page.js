import AccountForm from '../auth/form'
import { pageMetadata } from '../../lib/public-metadata'

export const metadata = pageMetadata('/forgot-password', 'Request a Password Reset', 'Request a link to reset your ApplyRix password.', { noindex: true })

export default function Page() {
  return <AccountForm mode="forgot-password" title="Send reset link" />
}
