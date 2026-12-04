import { expect, test } from '@playwright/test'

test('the final brand is shared by public, auth, and workspace surfaces', async ({ page }) => {
  await page.goto('/')
  const header = page.getByRole('banner')
  const gradient = /linear-gradient\(90deg, rgb\(19, 107, 228\) 0%, rgb\(9, 142, 182\) 100%\)/
  await expect(header.getByRole('link', { name: 'ApplyRix', exact: true })).toBeVisible()
  await expect(header.locator('.brand-mark path').first()).toHaveCSS('fill', 'rgb(19, 107, 228)')
  await expect(header.locator('.brand-mark path').last()).toHaveCSS('fill', 'rgb(8, 145, 178)')
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'ApplyRix', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Explore ApplyRix' })).toHaveCSS('background-image', gradient)

  await page.goto('/login')
  await expect(page.getByRole('button', { name: 'Sign in' })).toHaveCSS('background-image', gradient)
  const email = page.getByLabel('Email')
  await email.focus()
  await expect(email).toHaveCSS('outline-color', 'rgb(9, 90, 199)')
  await expect(email).toHaveCSS('box-shadow', /rgb\(173, 202, 247\)/)

  await page.goto('/dashboard')
  await expect(page.getByRole('complementary')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(page.getByRole('link', { name: 'Overview' })).toHaveCSS('background-color', 'rgb(234, 243, 255)')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(247, 249, 253)')
})

for (const width of [375, 390, 430, 768, 1024, 1440, 1920]) {
  test(`catalog and comparison at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your next move starts with clarity.')
    await expect(page.locator('.mk-hero').getByRole('link', { name: 'Take the product tour', exact: true })).toHaveAttribute('href', '/product-tour')
    const navigation = page.getByRole('navigation', { name: 'Main navigation' })
    const menu = page.getByRole('button', { name: 'Main menu' })
    if (width <= 768) {
      await expect(navigation).toBeHidden()
      await menu.focus()
      await page.keyboard.press('Enter')
      await expect(navigation).toBeVisible()
      await page.keyboard.press('Tab')
      await expect(navigation.getByRole('button', { name: 'Services' })).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(menu).toBeFocused()
      await expect(menu).toHaveAttribute('aria-expanded', 'false')
      await menu.click()
      await page.getByText('Product preview', { exact: true }).click()
      await expect(navigation).toBeHidden()
      await menu.click()
    }
    await expect(navigation.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login')
    await expect(navigation.getByRole('link', { name: /get started/i })).toHaveAttribute('href', '/demo')
    const services = navigation.getByRole('button', { name: 'Services', exact: true })
    await services.click()
    await expect(navigation.getByRole('link', { name: 'All services' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(services).toBeFocused()
    await expect(services).toHaveAttribute('aria-expanded', 'false')
    await navigation.getByRole('link', { name: 'Product Tour', exact: true }).click()
    await expect(page).toHaveURL(/\/product-tour$/)
    if (width <= 768) await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await page.goto('/')
    await page.getByRole('link', { name: 'Explore ApplyRix' }).click()
    await expect(page).toHaveURL(/#services$/)
    await expect(page.locator('#services')).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if (process.env.APPLYRIX_SCREENSHOTS && width === 1440) {
      await page.screenshot({ path: process.env.APPLYRIX_SCREENSHOTS + '/homepage.png', fullPage: true })
    }
    await page.getByRole('contentinfo').getByRole('link', { name: 'Services', exact: true }).click()
    await expect(page.locator('.sc-status').getByText('Planned', { exact: true })).toHaveCount(5)
    await page.getByRole('main').locator('a[href="/services/resume-enhancer"]').first().click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Resume Enhancer')
    await expect(page.getByRole('link', { name: /Try the sample demo/ })).toHaveAttribute('href', '/demo')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.getByRole('link', { name: 'Open workspace' }).click()
    await page.goto('/dashboard/resume')
    await page.getByLabel('Resume text').fill('Built SQL reports for operations.')
    await page.getByLabel('Job description phrases, one per line').fill('SQL\nKubernetes')
    await page.getByRole('button', { name: 'Compare phrases' }).click()
    await expect(page.getByText('Built SQL reports for operations.')).toBeVisible()
    await expect(page.getByText('No matching phrase found.')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect(errors).toEqual([])
    if (process.env.APPLYRIX_SCREENSHOTS && width === 375) {
      await page.screenshot({ path: process.env.APPLYRIX_SCREENSHOTS + '/mobile-comparison.png', fullPage: true })
    }
  })
}
