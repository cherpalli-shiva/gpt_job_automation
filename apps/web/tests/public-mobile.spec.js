import { expect, test } from '@playwright/test'

const publicPaths = [
  '/', '/services', '/services/resume-enhancer', '/services/application-tracker', '/services/job-application-automation', '/features', '/how-it-works', '/product-tour',
  '/demo', '/pricing', '/about', '/contact', '/faq', '/help', '/resources', '/blog',
  '/privacy', '/terms', '/login', '/signup', '/forgot-password', '/reset-password',
]

async function setTextScale(page, scale) {
  await page.evaluate(percent => {
    document.documentElement.style.fontSize = `${percent}%`
  }, scale)
  await page.evaluate(() => document.fonts.ready)
}

// Inspect text fragments, not just the width of the page or the element’s CSS box.
async function layoutProblems(locator) {
  return locator.evaluateAll(elements => elements.flatMap(element => {
    const box = element.getBoundingClientRect()
    if (!box.width || !box.height) return []
    const messages = []
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      if (text.parentElement.closest('.ar-demo-sr, [aria-hidden=true]')) continue
      for (const word of text.data.matchAll(/\S+/g)) {
        const range = document.createRange()
        range.setStart(text, word.index)
        range.setEnd(text, word.index + word[0].length)
        const fragments = [...range.getClientRects()]
        if (new Set(fragments.map(fragment => Math.round(fragment.top))).size > 1) messages.push(`split word: ${word[0]}`)
        if (fragments.some(fragment => fragment.width && (
          fragment.left < Math.max(-2, box.left - 2) ||
          fragment.right > Math.min(innerWidth + 2, box.right + 2)
        ))) messages.push(`text outside its box: ${word[0]}`)
      }
    }
    return messages.map(message => `${element.textContent.trim()}: ${message}`)
  }))
}

async function expectReadableSkills(grid) {
  const sections = grid.locator('section')
  await expect(sections).toHaveCount(2)
  const geometry = await grid.evaluate(element => {
    const gridBox = element.getBoundingClientRect()
    const [first, second] = [...element.children].map(node => {
      const { left, right, top, bottom } = node.getBoundingClientRect()
      const header = node.querySelector('h3').getBoundingClientRect()
      return { left, right, top, bottom, headingTop: header.top, headingBottom: header.bottom }
    })
    return { fullWidth: [first, second].every(item => Math.abs(item.left - gridBox.left) < 1 &&
      Math.abs(item.right - gridBox.right) < 1), separation: second.top - first.bottom,
    headingSeparation: second.headingTop - first.headingBottom }
  })
  expect(geometry.fullWidth).toBe(true)
  expect(geometry.separation).toBeGreaterThan(0)
  expect(geometry.headingSeparation).toBeGreaterThan(0)
  expect(await layoutProblems(grid.locator('h3, .ar-demo-chip'))).toEqual([])
}

for (const width of [375, 390, 430]) {
  for (const scale of [100, 150]) {
    test(`skills and demo controls stay readable at ${width}px / ${scale}% text`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.goto('/demo')
      await setTextScale(page, scale)
      const score = page.locator('.ar-demo-score')
      const checkbox = score.getByRole('checkbox', { name: /include confirmed sample notes/i })
      const scoreGrid = score.locator('.ar-demo-skills')
      await expectReadableSkills(scoreGrid)
      await score.getByText('Read Alex’s sample evidence').tap()
      await expect(score.getByText(/used excel to validate inputs/i)).toBeVisible()
      await checkbox.tap()
      await expect(checkbox).toBeChecked()
      await expect(score.getByRole('status')).toContainText('Proposed score 89 out of 100. 6 of 7 skills matched. 3 suggested edits.')
      await expect(scoreGrid.getByRole('heading', { name: 'Still missing' })).toBeVisible()
      await expectReadableSkills(scoreGrid)
      if (width === 375 && scale === 150) {
        const chipRows = await scoreGrid.locator('section').first().getByRole('listitem').evaluateAll(
          chips => new Set(chips.map(chip => Math.round(chip.getBoundingClientRect().top))).size,
        )
        expect(chipRows).toBeGreaterThan(1)
      }
      await checkbox.tap()
      await expect(score.getByRole('status')).toContainText('Proposed score 45 out of 100. 3 of 7 skills matched. 1 suggested edit.')
      await expectReadableSkills(scoreGrid)
      await expect(score.locator('.ar-demo-ring-arc').first()).toHaveCSS('animation-name', 'none')

      const bullet = page.getByRole('tab', { name: 'Enhanced', exact: true })
      await bullet.tap()
      await expect(page.getByRole('tabpanel', { name: 'Enhanced' }).locator('mark').first()).toBeVisible()

      await page.goto('/product-tour')
      await setTextScale(page, scale)
      const tour = page.locator('.ar-demo-tour')
      const progress = tour.locator('.ar-demo-tour-progress span')
      const steps = tour.getByRole('tab')
      await expect(tour.getByRole('button', { name: 'Previous' })).toBeDisabled()
      expect(await progress.evaluate(element => parseFloat(getComputedStyle(element).transitionDuration))).toBeLessThan(.01)
      for (const [index, panel] of ['Input', 'Job', 'Analysis', 'Results', 'Changes', 'Export'].entries()) {
        if (index > 0) await tour.getByRole('button', { name: `Next: ${panel}` }).tap()
        await expect(steps.nth(index)).toHaveAttribute('aria-selected', 'true')
        await expect(progress).toHaveAttribute('style', new RegExp(String((index + 1) / 6).replace('.', '\\.')))
        const active = tour.getByRole('tabpanel', { name: new RegExp(panel) })
        await expect(active).toBeVisible()
        expect(await layoutProblems(tour.locator('[role="tab"], [data-active="true"] :is(h3, .ar-demo-chip, dd, a, dt)'))).toEqual([])
        if (panel === 'Analysis') await expectReadableSkills(active.locator('.ar-demo-skills'))
      }
      for (const format of ['PDF', 'DOCX']) await expect(tour.getByRole('link', { name: `Download sample ${format}` })).toBeVisible()
      await tour.getByRole('button', { name: 'Previous' }).tap()
      await expect(steps.nth(4)).toHaveAttribute('aria-selected', 'true')
      await steps.last().tap()
      await tour.getByRole('button', { name: 'Start over' }).tap()
      await expect(steps.first()).toHaveAttribute('aria-selected', 'true')
    })
  }

  test(`public pages have readable headings and controls at ${width}px / 150% text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    for (const route of publicPaths) {
      await page.goto(route)
      await setTextScale(page, 150)
      await expect(page.getByRole('main').getByRole('heading', { level: 1 }), route).toBeVisible()
      expect(await layoutProblems(page.locator('main :is(h1, h2, h3, summary, .button, .mk-button-secondary, .ar-demo-chip):visible')), route).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route).toBe(true)
    }
  })
}

test('mobile WebKit animates the sample rings, bars and tour progress when motion is enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/demo')
  const score = page.locator('.ar-demo-score')
  await score.scrollIntoViewIfNeeded()
  await expect(score).toHaveAttribute('data-score-entered', '')
  await expect(score.locator('.ar-demo-ring-arc').first()).toHaveCSS('animation-name', 'ar-demo-ring-in')
  const barAnimation = await score.locator('.ar-demo-meter span').first().evaluate(element => getComputedStyle(element, '::after').animationName)
  expect(barAnimation).toBe('ar-demo-meter-in')
  await score.getByRole('checkbox', { name: /include confirmed sample notes/i }).tap()
  await expect(score.locator('.ar-demo-ring-arc').last()).toHaveCSS('transition-property', 'stroke-dasharray')

  await page.getByRole('tab', { name: 'Enhanced', exact: true }).tap()
  await expect(page.getByRole('tabpanel', { name: 'Enhanced' })).toHaveCSS('animation-name', 'mk-rise')
  const tour = page.locator('.ar-demo-tour')
  await tour.getByRole('button', { name: 'Next: Job' }).tap()
  await expect(tour.getByRole('tabpanel', { name: /Job/ })).toHaveCSS('animation-name', 'mk-rise')
  await expect(tour.locator('.ar-demo-tour-progress span')).toHaveCSS('transition-property', 'transform')
})
