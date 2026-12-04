import AccountForm from '../auth/form'
import { pageMetadata } from '../../lib/public-metadata'

export const metadata = pageMetadata('/login', 'Sign In', 'Sign in to your ApplyRix career workspace.', { noindex: true })

export default function Page() {
  return <AccountForm mode="login" title="Sign in" />
}
