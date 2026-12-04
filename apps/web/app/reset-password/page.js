import AccountForm from '../auth/form'
import { pageMetadata } from '../../lib/public-metadata'

export const metadata = pageMetadata('/reset-password', 'Set a New Password', 'Choose a new password for your ApplyRix account.', { noindex: true })

export default function Page() {
  return <AccountForm mode="reset-password" title="Set new password" />
}
