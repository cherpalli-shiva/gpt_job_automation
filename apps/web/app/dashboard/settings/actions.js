'use server'

import { revalidatePath } from 'next/cache'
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
