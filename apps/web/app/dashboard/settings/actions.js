'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { authClient } from '../../../lib/auth'

export async function updateProfile(previous, form) {
  const client = await authClient()
  if (!client) return { message: 'Account access is unavailable.' }
  const name = String(form.get('displayName') ?? '').trim()
  if (name.length > 120) return { message: 'Display names can contain up to 120 characters.' }
  const { error } = await client.auth.updateUser({ data: { display_name: name } })
  if (error) return { message: 'The profile could not be saved.' }
  revalidatePath('/dashboard/settings')
  return { message: 'Profile saved.' }
}

export async function closeAccount(previous, form) {
  if (form.get('confirmation') !== 'DELETE MY ACCOUNT') return { message: 'Enter the confirmation text exactly.' }
  const client = await authClient()
  if (!client) return { message: 'Account access is unavailable.' }
  const { data: { user } } = await client.auth.getUser()
  if (!user?.email) return { message: 'Sign in to continue.' }
  const { data, error } = await client.auth.signInWithPassword({ email: user.email, password: String(form.get('password')) })
  if (error || data.user?.id !== user.id || !data.session) return { message: 'Password verification failed.' }
  const origin = process.env.RESUME_SERVICE_URL ?? 'http://127.0.0.1:8010'
  const response = await fetch(new URL('/api/v1/account/delete', origin), {
    method: 'POST', headers: { Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ confirmation: 'DELETE MY ACCOUNT' }), signal: AbortSignal.timeout(15000),
  }).catch(() => null)
  if (!response?.ok) return { message: 'Account deletion could not be confirmed. Check the account service configuration.' }
  await client.auth.signOut({ scope: 'local' })
  redirect('/login')
}
