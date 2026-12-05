import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'

// This suite uses the isolated local GoTrue instance and SMTP sink.
const mailOrigin = process.env.APPLYRIX_TEST_MAIL_ORIGIN
const base = process.env.APPLYRIX_TEST_AUTH_ORIGIN
test.skip(!mailOrigin || !base, 'Requires the isolated local Supabase and mail sink')

test('verified signup, resend, login, logout, and one-time password recovery', async ({ browser, request }) => {
  const context = await browser.newContext({ baseURL: base, ignoreHTTPSErrors: true, viewport: {width: 390, height: 844} })
  const page = await context.newPage()
  const email = 'fixture-' + randomUUID().slice(0, 8) + '@example.test'
  const password = 'Synthetic-password-74'
  const replacement = 'Synthetic-new-password-86'

  async function messages() {
    const list = await request.get(mailOrigin + '/api/v1/messages')
    return ((await list.json()).messages ?? []).filter(row => row.To.some(address => address.Address === email))
  }
  async function newestLink() {
    const [first] = await messages()
    const result = await request.get(mailOrigin + '/api/v1/message/' + first.ID)
    const { Text, HTML } = await result.json()
    const link = (Text || HTML).match(/https?:\/\/127\.0\.0\.1:\d+\/auth\/confirm\?[^\s"<>]+/)
    if (!link) throw new Error('Synthetic delivery did not include a verification URL.')
    return link[0].replaceAll('&amp;', '&')
  }
  async function login(secret) {
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password', {exact: true}).fill(secret)
    await page.getByRole('button', {name: 'Sign in', exact: true}).click()
  }

  try {
    await page.goto('/signup')
    await page.getByLabel('Full name').fill('Fictional Analyst')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password', {exact: true}).fill(password)
    await page.getByLabel('Confirm password').fill('Mismatched-password-74')
    await page.getByRole('button', {name: 'Create account', exact: true}).click()
    await expect(page.getByRole('status')).toContainText('passwords do not match')
    // React clears uncontrolled fields after a handled server action.
    await page.getByLabel('Full name').fill('Fictional Analyst')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password', {exact: true}).fill(password)
    await page.getByLabel('Confirm password').fill(password)
    await page.getByRole('button', {name: 'Create account', exact: true}).click()
    await expect(page).toHaveURL(/\/verify-email/)
    await expect.poll(async () => (await messages()).length).toBe(1)
    await page.getByLabel('Email').fill(email)
    await page.getByRole('button', {name: 'Resend verification link'}).click()
    await expect(page.getByRole('status')).toContainText('one minute')

    await page.goto('/login')
    await login(password)
    await expect(page.getByRole('status')).toContainText('Sign-in failed')

    // The isolated GoTrue fixture has a one-second SMTP interval.
    await new Promise(resolve => setTimeout(resolve, 1200))
    // Reset the browser cooldown in this synthetic fixture. Provider limits still apply.
    await context.clearCookies({ name: 'applyrix-email-cooldown' })
    await page.goto('/verify-email')
    await page.getByLabel('Email').fill(email)
    await page.getByRole('button', {name: 'Resend verification link'}).click()
    await expect.poll(async () => (await messages()).length).toBe(2)
    await page.goto(await newestLink())
    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByRole('heading', {name: 'Your services'})).toBeVisible()
    for (const endpoint of ['/api/documents', '/api/projects']) {
      const workspace = await page.request.get(endpoint)
      expect(workspace.ok()).toBe(true)
      expect(await workspace.json()).toEqual([])
    }
    await page.goto('/dashboard/settings')
    await expect(page.getByLabel('Display name')).toHaveValue('Fictional Analyst')
    await page.getByRole('button', {name:'Workspace menu'}).click()
    await page.getByRole('button', {name: 'Sign out'}).click()
    await expect(page).toHaveURL(/\/login$/)

    await context.clearCookies({ name: 'applyrix-email-cooldown' })
    await page.goto('/forgot-password')
    await page.getByLabel('Email').fill(email)
    await page.getByRole('button', {name:'Send reset link'}).click()
    await expect.poll(async () => (await messages()).length).toBe(3)
    const recovery = await newestLink()
    await page.goto(recovery)
    await expect(page).toHaveURL(/\/reset-password/)
    await page.getByLabel('Password', {exact: true}).fill(replacement)
    await page.getByLabel('Confirm password').fill(replacement)
    await page.getByRole('button', {name:'Set new password'}).click()
    await expect(page).toHaveURL(/notice=password-updated/)
    await login(replacement)
    await expect(page).toHaveURL(/\/dashboard$/)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.reload()
    await expect(page).toHaveURL(/\/dashboard$/)
    await page.getByRole('button', {name:'Workspace menu'}).click()
    await page.getByRole('button', {name:'Sign out'}).click()
    await expect(page).toHaveURL(/\/login$/)
    await page.goto('/dashboard/resume-enhancer')
    await expect(page).toHaveURL(/\/login\?next=/)
    await page.goto(recovery)
    await expect(page).toHaveURL(/\/forgot-password\?notice=link-invalid/)
  } finally {
    await context.close()
  }
})
