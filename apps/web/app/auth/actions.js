'use server'

import { redirect } from 'next/navigation'
import { authClient } from '../../lib/auth'

export async function accountAction(mode, previous, form) {
  const client = await authClient()
  if (!client) return { message: 'Account access is unavailable in this environment.' }
  const email = String(form.get('email') ?? '').trim()
  const password = String(form.get('password') ?? '')
  const origin = process.env.APP_ORIGIN
  if (mode === 'login') {
    const { error } = await client.auth.signInWithPassword({ email, password })
    if (error) return { message: 'Sign-in failed. Verify your credentials and email verification status.' }
    redirect('/dashboard')
  }
  if (mode === 'reset-password') {
    const { error } = await client.auth.updateUser({ password })
    return { message: error ? 'The reset session expired or the password did not meet the requirements.' : 'Password updated. You can return to your workspace.' }
  }
  if (!origin) return { message: 'Account email is unavailable in this environment.' }
  if (mode === 'signup') {
    const { error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: new URL('/auth/confirm', origin).href } })
    return { message: error ? 'Registration failed. Check the email and password requirements.' : 'Check your email to verify your account.' }
  }
  await client.auth.resetPasswordForEmail(email, { redirectTo: new URL('/auth/confirm?flow=recovery', origin).href })
  return { message: 'If an account exists, you’ll receive a reset link.' }
}

export async function signOut() {
  const client = await authClient()
  if (client) await client.auth.signOut({ scope: 'local' })
  redirect('/login')
}
