'use client'

import { useActionState } from 'react'
import { accountAction } from './actions'

export default function AccountForm({ mode, title }) {
  const [state, submit, pending] = useActionState(accountAction.bind(null, mode), {})
  return <main>
    <p><a href="/">ApplyRix</a></p>
    <h1>{title}</h1>
    <form action={submit} className="account-form">
      {mode !== 'reset-password' && <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>}
      {mode !== 'forgot-password' && <label>Password<input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'login' ? 1 : 12} maxLength={72} required /></label>}
      <button disabled={pending}>{pending ? 'Submitting…' : title}</button>
    </form>
    {state.message && <p role="status">{state.message}</p>}
    <p><a href="/login">Sign in</a> · <a href="/signup">Create an account</a> · <a href="/forgot-password">Forgot password</a></p>
  </main>
}
