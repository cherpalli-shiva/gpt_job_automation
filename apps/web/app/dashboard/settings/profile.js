'use client'

import { useActionState } from 'react'
import { updateProfile } from './actions'

export default function Profile({ displayName }) {
  const [state, action, pending] = useActionState(updateProfile, {})
  return <form className="account-form" action={action}>
    <label>Display name<input name="displayName" autoComplete="name" maxLength={120} defaultValue={displayName} /></label>
    <button disabled={pending}>Save profile</button>
    {state.message && <p role="status">{state.message}</p>}
  </form>
}
