'use client'

import { useActionState, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { accountAction, googleSignIn } from './actions'
import { accountLink } from '../../lib/auth-routing'
import './auth.css'

const accountCopy = {
  login: {
    intro: 'Sign in with the email and password you use for ApplyRix.',
    links: [
      ['New to ApplyRix?', 'Get started', '/signup'],
      [null, 'Forgot password', '/forgot-password'],
    ],
  },
  signup: {
    intro: 'Create an account to save your resume versions and tailoring projects.',
    next: 'After you submit, check your inbox for the verification link. If you don’t see it, check your spam or junk folder.',
    links: [['Already have an account?', 'Sign in', '/login']],
  },
  resend: {
    intro: 'If verification is still needed, request a new link for the email address used at registration.',
    links: [["Already verified?", 'Sign in', '/login']],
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

const notices = {
  'google-unavailable': 'Google sign-in is unavailable. You can sign in with email.',
  'google-failed': 'Google sign-in did not complete. Try again or use email.',
  'account-unavailable': 'Your workspace could not be opened. Sign in again to retry.',
  'staging-access': 'This staging workspace is restricted to approved testers.',
  'password-updated': 'Password changed. Sign in with your new password.',
  'link-invalid': 'This link is invalid or has expired. Request a new one.',
}

function GoogleButton({ label, enabled }) {
  const { pending } = useFormStatus()
  return <button type="submit" className="auth-google" disabled={!enabled || pending}>
    <img src="/google-g.png" alt="" width="18" height="18" />
    {pending ? 'Connecting…' : label}
  </button>
}

export default function AccountForm({ mode, title, destination, notice, googleEnabled }) {
  const [state, submit, pending] = useActionState(accountAction.bind(null, mode, destination), {})
  const [showPassword, setShowPassword] = useState(false)
  const showGoogle = mode === 'login' || mode === 'signup'
  const { intro, links, next } = accountCopy[mode]
  const hasNewPassword = mode === 'signup' || mode === 'reset-password'
  const feedback = typeof notice === 'string' && Object.hasOwn(notices, notice) ? notices[notice] : null

  return <main className="auth-panel" id="main-content" tabIndex={-1}>
    <div className="auth-heading">
      <p className="eyebrow">ApplyRix account</p>
      <h1>{title}</h1>
      <p>{intro}</p>
    </div>
    <form action={submit} className="account-form" aria-busy={pending}>
      {mode === 'signup' && <label>Full name<input name="name" autoComplete="name" required maxLength={120} /></label>}
      {mode !== 'reset-password' && <label>
        Email
        <input name="email" type="email" autoComplete="email" required maxLength={254} />
      </label>}
      {(hasNewPassword || mode === 'login') && <div className="auth-password-field">
        <label>
          Password
          <input name="password" type={showPassword ? "text" : "password"} autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            minLength={mode === 'login' ? 1 : 12} maxLength={72} required
            aria-describedby={hasNewPassword ? 'auth-password-hint' : undefined} />
        </label>
        <button type="button" className="auth-show" onClick={() => setShowPassword(value => !value)}>
          {showPassword ? 'Hide password' : 'Show password'}
        </button>
        {hasNewPassword && <><p id="auth-password-hint">Use at least 12 characters and at most 72 bytes.</p>
          <label>Confirm password<input type={showPassword ? "text" : "password"} name="confirmPassword"
            autoComplete="new-password" required maxLength={72} /></label></>}
        {mode === 'signup' && <p>Review the current <a href="/terms">Terms</a> and <a href="/privacy">Privacy information</a>.</p>}
      </div>}
      <button type="submit" disabled={pending}>{pending ? 'Submitting…' : mode === 'resend' ? 'Resend verification link' : title}</button>
    </form>
    <p className="auth-feedback" role="status" aria-atomic="true">{pending ? 'Submitting…' : state.message || feedback}</p>
    {pending && <div className="mk-skeleton" aria-hidden="true"><span /><span /></div>}
    {next && <div className="auth-next">
      <p><strong>What happens next</strong></p>
      <p>{next}</p>
    </div>}
    {showGoogle && <form className="auth-provider" action={googleSignIn.bind(null, destination)}>
      <GoogleButton enabled={googleEnabled} label={mode === 'signup' ? 'Sign up with Google' : 'Sign in with Google'} />
      {!googleEnabled && <p>Google sign-in is unavailable in this environment.</p>}
    </form>}
    <nav className="auth-links" aria-label="Account options">
      {links.map(([prompt, label, href]) => <p key={href}>
        {prompt && <>{prompt}{' '}</>}<a href={accountLink(href, destination)}>{label}</a>
      </p>)}
    </nav>
  </main>
}
