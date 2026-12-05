'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { authClient } from '../../lib/auth'
import { accountLink, authCookie, authOrigin, destinationCookie, recoveryCookie, safeDestination, stagingAccessAllowed } from '../../lib/auth-routing'
import { hasRecoverySession, initializeAccount, rememberDestination } from '../../lib/account-session'

const unavailable = 'Account access is temporarily unavailable. Try again later.'
const emailCooldown = 'applyrix-email-cooldown'

function mailError(error) {
  if (!error || ['email_exists', 'user_already_exists', 'user_not_found', 'email_not_confirmed'].includes(error.code)) return null
  if (error.status === 429 || error.code === 'over_email_send_rate_limit') return 'Too many attempts. Wait before requesting another email.'
  if (error.code === 'email_address_invalid') return 'Enter a valid email address.'
  return 'Account email is temporarily unavailable. Try again later.'
}

export async function accountAction(mode, next, previous, form) {
  const client = await authClient()
  const origin = authOrigin()
  if (!client || !origin) return { message: unavailable }
  const email = String(form.get('email') ?? '').trim()
  const password = String(form.get('password') ?? '')
  const name = String(form.get('name') ?? '').trim()
  const newPassword = mode === 'signup' || mode === 'reset-password'
  if (mode !== 'reset-password' && (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254)) {
    return { message: 'Enter a valid email address.' }
  }
  if (mode !== 'reset-password' && !stagingAccessAllowed(email)) {
    return { message: 'This staging workspace is restricted to approved testers.' }
  }
  if (newPassword && (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72)) {
    return { message: 'Use at least 12 characters and at most 72 bytes for your password.' }
  }
  if (newPassword && password !== form.get('confirmPassword')) return { message: 'The passwords do not match.' }
  if (mode === 'signup' && (!name || name.length > 120)) return { message: 'Enter your full name, up to 120 characters.' }

  const jar = await cookies()
  if (mode === 'login') {
    if (!password || Buffer.byteLength(password, 'utf8') > 72) return { message: 'Enter a valid password.' }
    const { data, error } = await client.auth.signInWithPassword({ email, password }).catch(() => ({ error: { status: 503 } }))
    if (error) return { message: (error.status === 0 || error.status >= 500) ? unavailable : 'Sign-in failed. Check your credentials and email verification.' }
    if (!await initializeAccount(data.session)) {
      await client.auth.signOut({ scope: 'local' }).catch(() => null)
      return { message: unavailable }
    }
    redirect(safeDestination(next))
  }
  if (mode === 'reset-password') {
    const { data } = await client.auth.getSession()
    if (!await hasRecoverySession(data.session)) return { message: 'Open a fresh password recovery link to continue.' }
    const { error } = await client.auth.updateUser({ password }).catch(() => ({ error: { status: 503 } }))
    if (error) return { message: 'The password could not be changed. Request a fresh link or choose a different password.' }
    jar.delete(recoveryCookie)
    await client.auth.signOut({ scope: 'local' }).catch(() => null)
    redirect(accountLink('/login', next, 'password-updated'))
  }
  if (jar.has(emailCooldown)) return { message: 'Wait at least one minute before requesting another email.' }
  const callback = new URL('/auth/confirm', origin).href
  try {
    let error
    if (mode === 'signup') {
      const result = await client.auth.signUp({ email, password, options: {
        emailRedirectTo: callback, data: { display_name: name },
      } })
      error = result.error
      if (error?.code === 'weak_password') return { message: 'Choose a stronger, unique password.' }
      if (result.data.session) {
        await client.auth.signOut({ scope: 'local' })
        return { message: 'Registration is unavailable until email verification is configured.' }
      }
    } else if (mode === 'resend') {
      ({ error } = await client.auth.resend({ type: 'signup', email, options: { emailRedirectTo: callback } }))
    } else if (mode === 'forgot-password') {
      ({ error } = await client.auth.resetPasswordForEmail(email, { redirectTo: callback + '?flow=recovery' }))
    } else {
      return { message: unavailable }
    }
    const failure = mailError(error)
    if (failure) return { message: failure }
    await rememberDestination(next)
    jar.set(emailCooldown, '1', authCookie({ maxAge: 60 }))
  } catch {
    return { message: unavailable }
  }
  if (mode === 'signup') redirect(accountLink('/verify-email', next))
  return { message: mode === 'resend'
    ? 'If verification is needed, check your inbox for a new link.'
    : 'If recovery is available for this address, check your inbox for a reset link.' }
}

export async function googleSignIn(next) {
  const failure = accountLink('/login', next, 'google-unavailable')
  const origin = authOrigin()
  const client = await authClient()
  if (!client || !origin || process.env.SUPABASE_GOOGLE_ENABLED !== 'true') redirect(failure)
  let url
  try {
    const result = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: new URL('/auth/callback', origin).href, scopes: 'openid email profile', skipBrowserRedirect: true },
    })
    const candidate = new URL(result.data.url)
    if (!result.error && candidate.origin === new URL(process.env.SUPABASE_URL).origin
        && candidate.pathname === '/auth/v1/authorize') {
      await rememberDestination(next)
      url = candidate.href
    }
  } catch {
    // Provider details are intentionally omitted from the user-facing error.
  }
  redirect(url || failure)
}

export async function signOut() {
  const client = await authClient()
  if (client) await client.auth.signOut({ scope: 'local' }).catch(() => null)
  const jar = await cookies()
  jar.delete(recoveryCookie)
  jar.delete(destinationCookie)
  if (client) {
    const host = new URL(process.env.SUPABASE_URL).hostname.split('.')[0]
    const sessionCookie = 'sb-' + host + '-auth-token'
    for (const { name } of jar.getAll()) {
      if (name === sessionCookie || name.startsWith(sessionCookie + '.') || name.startsWith(sessionCookie + '-')) {
        jar.set(name, '', authCookie({ maxAge: 0 }))
      }
    }
  }
  redirect('/login')
}
