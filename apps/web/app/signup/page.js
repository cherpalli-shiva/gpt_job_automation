import AccountForm from '../auth/form'
import { pageMetadata } from '../../lib/public-metadata'

export const metadata = pageMetadata('/signup', 'Create an Account', 'Create an ApplyRix account and verify your email.', { noindex: true })

export default function Page() {
  return <AccountForm mode="signup" title="Create account" />
}
