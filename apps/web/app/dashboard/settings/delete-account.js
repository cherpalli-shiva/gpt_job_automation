'use client'

import { useActionState } from 'react'
import { closeAccount } from './actions'

export default function DeleteAccount() {
  const [state, submit, pending] = useActionState(closeAccount, {})
  return <details><summary>Delete my account</summary>
    <p>This permanently removes your resumes, projects, saved versions and profile. Identity removal continues in the background.</p>
    <form action={submit} className="account-form">
      <label>Current password<input name="password" type="password" autoComplete="current-password" required /></label>
      <label>Type DELETE MY ACCOUNT to confirm<input name="confirmation" required autoComplete="off" /></label>
      <button className="button-danger" disabled={pending}>Permanently delete account</button>
      <p role="status">{state.message}</p>
    </form>
  </details>
}
