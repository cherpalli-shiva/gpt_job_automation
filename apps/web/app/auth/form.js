'use client'

import { useActionState } from 'react'
import { accountAction } from './actions'
import './auth.css'

const accountCopy = {
  login: {
    intro: 'Sign in with the email and password you use for ApplyRix.',
    links: [
      ['New to ApplyRix?', 'Create an account', '/signup'],
      [null, 'Forgot password', '/forgot-password'],
    ],
  },
  signup: {
    intro: 'Create an account to save your resume versions and tailoring projects.',
    next: 'After you submit, check your inbox for the verification link. If you don’t see it, check your spam or junk folder.',
    links: [['Already have an account?', 'Sign in', '/login']],
  },
  'forgot-password': {
    intro: 'Enter the email address you use for ApplyRix. If it matches an account, we’ll email you a reset link.',
    next: 'Open the link to set a new password. If the email doesn’t arrive, check your spam or junk folder.',
    links: [['Remembered your password?', 'Sign in', '/login']],
  },
  'reset-password': {
    intro: 'Choose a new password after opening the reset link in your email.',
    links: [
      ['Already updated your password?', 'Sign in', '/login'],
      ['Link expired?', 'Forgot password', '/forgot-password'],
    ],
  },
}

export default function AccountForm({ mode, title }) {
  const [state, submit, pending] = useActionState(accountAction.bind(null, mode), {})
  const { intro, links, next } = accountCopy[mode]
  const hasNewPassword = mode === 'signup' || mode === 'reset-password'

  return <main className="auth-panel" id="main-content" tabIndex={-1}>
    <div className="auth-heading">
      <p className="eyebrow">ApplyRix account</p>
      <h1>{title}</h1>
      <p>{intro}</p>
    </div>
    <form action={submit} className="account-form" aria-busy={pending}>
      {mode !== 'reset-password' && <label>
        Email
        <input name="email" type="email" autoComplete="email" required maxLength={254} />
      </label>}
      {mode !== 'forgot-password' && <div className="auth-password-field">
        <label>
          Password
          <input name="password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            minLength={mode === 'login' ? 1 : 12} maxLength={72} required
            aria-describedby={hasNewPassword ? 'auth-password-hint' : undefined} />
        </label>
        {hasNewPassword && <p id="auth-password-hint">Use 12 to 72 characters.</p>}
      </div>}
      <button type="submit" disabled={pending}>{pending ? 'Submitting…' : title}</button>
    </form>
    <p className="auth-feedback" role="status" aria-atomic="true">{pending ? 'Submitting…' : state.message}</p>
    {pending && <div className="mk-skeleton" aria-hidden="true"><span /><span /></div>}
    {next && <div className="auth-next">
      <p><strong>What happens next</strong></p>
      <p>{next}</p>
    </div>}
    <nav className="auth-links" aria-label="Account options">
      {links.map(([prompt, label, href]) => <p key={href}>
        {prompt && <>{prompt}{' '}</>}<a href={href}>{label}</a>
      </p>)}
    </nav>
  </main>
}
