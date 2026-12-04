import { expect, test } from '@playwright/test'

for (const width of [375, 768, 1024, 1440]) {
  test(`catalog and comparison at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    if (process.env.APPLYRIX_SCREENSHOTS && width === 1440) {
      await page.screenshot({ path: process.env.APPLYRIX_SCREENSHOTS + '/homepage.png', fullPage: true })
    }
    await page.getByRole('link', { name: 'Services', exact: true }).click()
    await expect(page.getByText('Coming soon')).toHaveCount(2)
    await page.getByRole('link', { name: 'View service' }).click()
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
