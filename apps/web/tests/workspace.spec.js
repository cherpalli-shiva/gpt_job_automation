import { expect, test } from '@playwright/test'

for (const width of [375, 768, 1024, 1440]) {
  test(`catalog and comparison at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your next move starts with clarity.')
    await expect(page.getByRole('link', { name: 'See how it works', exact: true })).toHaveAttribute('href', '/how-it-works')
    const navigation = page.getByRole('navigation', { name: 'Main navigation' })
    const menu = page.getByRole('button', { name: 'Main menu' })
    if (width <= 768) {
      await expect(navigation).toBeHidden()
      await menu.focus()
      await page.keyboard.press('Enter')
      await expect(navigation).toBeVisible()
      await page.keyboard.press('Tab')
      await expect(navigation.getByRole('link', { name: 'Features' })).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(menu).toBeFocused()
      await expect(menu).toHaveAttribute('aria-expanded', 'false')
      await menu.click()
      await page.getByText('New V2', { exact: true }).click()
      await expect(navigation).toBeHidden()
      await menu.click()
    }
    await expect(navigation.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login')
    await expect(navigation.getByRole('link', { name: 'Open workspace' })).toHaveAttribute('href', '/dashboard')
    await navigation.getByRole('link', { name: 'Product tour' }).click()
    await expect(page).toHaveURL(/#product-tour$/)
    await expect(page.locator('#product-tour')).toBeFocused()
    if (width <= 768) await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await page.getByRole('link', { name: 'Explore ApplyRix' }).click()
    await expect(page).toHaveURL(/#services$/)
    await expect(page.locator('#services')).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if (process.env.APPLYRIX_SCREENSHOTS && width === 1440) {
      await page.screenshot({ path: process.env.APPLYRIX_SCREENSHOTS + '/homepage.png', fullPage: true })
    }
    await page.getByRole('contentinfo').getByRole('link', { name: 'Services', exact: true }).click()
    await expect(page.getByText('Coming soon')).toHaveCount(2)
    await page.getByRole('link', { name: 'View service' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Make your experience stand out. Truthfully.')
    await expect(page.getByRole('region', { name: 'Illustrative resume review' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.getByRole('link', { name: 'Open workspace' }).click()
    await page.getByRole('link', { name: 'Compare phrases with sample text' }).click()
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
