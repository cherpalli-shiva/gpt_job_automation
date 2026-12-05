import { expect, test } from '@playwright/test'
import sampleScores from '../lib/resume-demo-scores.json' with { type: 'json' }
import robots from '../app/robots'
import sitemap from '../app/sitemap'
import { pageMetadata } from '../lib/public-metadata'

const publicPaths = [
  '/', '/services', '/services/resume-enhancer', '/services/application-tracker', '/services/job-application-automation', '/features', '/how-it-works', '/product-tour',
  '/demo', '/pricing', '/about', '/contact', '/faq', '/help', '/resources', '/blog',
  '/privacy', '/terms', '/login', '/signup', '/verify-email', '/forgot-password', '/reset-password',
]

test('all public routes and document links resolve, without allowing preview indexing', async ({ page, request }) => {
  const found = new Set(publicPaths)
  const titles = new Set()
  const failure = []
  page.on('pageerror', error => failure.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') failure.push(message.text())
  })
  page.on('requestfailed', req => {
    if (req.failure()?.errorText !== 'net::ERR_ABORTED') failure.push(req.url())
  })
  page.on('response', response => {
    if (response.status() >= 400) failure.push(`${response.status()} ${response.url()}`)
  })
  for (const route of publicPaths) {
    expect((await page.goto(route))?.status(), route).toBe(200)
    await expect(page.getByRole('heading', { level: 1 }), route).toHaveCount(1)
    await expect(page.locator('meta[name=description]'), route).toHaveAttribute('content', /.+/)
    await expect(page.locator('meta[name=robots]'), route).toHaveAttribute('content', /noindex/)
    expect(titles.has(await page.title()), route).toBe(false)
    titles.add(await page.title())
    const links = await page.locator('a[href]').evaluateAll(nodes => nodes.map(node => {
      const { origin, pathname, hash } = new URL(node.href)
      return origin === location.origin ? [pathname, hash] : null
    }).filter(Boolean))
    for (const [pathname, hash] of links) {
      found.add(pathname)
      if (pathname === route && hash) {
        expect(await page.evaluate(id => Boolean(document.getElementById(id)), hash.slice(1)), `${route}${hash}`).toBe(true)
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route).toBe(true)
  }
  for (const path of found) expect((await request.get(path)).status(), path).toBe(200)
  expect(failure).toEqual([])
  expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /')
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain('<loc>')
  expect((await request.get('/services/job-automation')).status()).toBe(200)
  expect((await request.get('/services/email-automation')).status()).toBe(200)
})

for (const width of [375, 390, 430, 768, 1024, 1440, 1920]) {
  test(`public pages fit the viewport at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    for (const route of publicPaths) {
      await page.goto(route)
      await page.evaluate(() => document.fonts.ready)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route).toBe(true)
    }
  })
}

test('production SEO uses the configured canonical origin and excludes gated pages', () => {
  const keys = ['APPLYRIX_ALLOW_INDEXING', 'APPLYRIX_PUBLIC_ORIGIN', 'VERCEL_ENV']
  const before = Object.fromEntries(keys.map(key => [key, process.env[key]]))
  try {
    process.env.APPLYRIX_ALLOW_INDEXING = 'true'
    process.env.APPLYRIX_PUBLIC_ORIGIN = 'https://careers.example.com'
    process.env.VERCEL_ENV = 'production'
    const meta = pageMetadata('/features', 'Features', 'Feature description')
    expect(meta.alternates.canonical).toBe('https://careers.example.com/features')
    expect(meta.openGraph.images[0].url).toBe('https://careers.example.com/applyrix-social.png')
    expect(meta.robots.index).toBe(true)
    expect(pageMetadata('/login', 'Login', 'Sign in', { noindex: true }).alternates).toBeUndefined()
    expect(robots().sitemap).toBe('https://careers.example.com/sitemap.xml')
    const urls = sitemap().map(({ url }) => url)
    expect(urls).toContain('https://careers.example.com/features')
    expect(urls).not.toContain('https://careers.example.com/login')
    expect(urls).not.toContain('https://careers.example.com/privacy')
    process.env.VERCEL_ENV = 'preview'
    expect(sitemap()).toEqual([])
    process.env.VERCEL_ENV = 'production'
    process.env.APPLYRIX_PUBLIC_ORIGIN = 'https://some-preview.trycloudflare.com'
    expect(pageMetadata('/', 'Home', 'Description').robots.index).toBe(false)
  } finally {
    for (const key of keys) {
      if (before[key] === undefined) delete process.env[key]
      else process.env[key] = before[key]
    }
  }
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('public pages render immediately and all tour stages remain readable', async ({ page }) => {
    for (const route of publicPaths) {
      await page.goto(route)
      await expect(page.getByRole('main').getByRole('heading', { level: 1 }), route).toBeVisible()
    }

    await page.goto('/')
    const platformStages = page.locator('.po-stage')
    await expect(platformStages).toHaveCount(6)
    for (const stage of await platformStages.all()) await expect(stage).toBeVisible()

    for (const route of ['/product-tour', '/demo']) {
      await page.goto(route)
      const panels = page.locator('.ar-demo-tour-panel')
      await expect(panels).toHaveCount(6)
      for (const panel of await panels.all()) await expect(panel).toBeVisible()
      await expect(page.getByRole('link', { name: 'Download sample PDF' })).toBeVisible()
      await expect(page.getByRole('link', { name: 'Download sample DOCX' })).toBeVisible()
    }
  })
})

test('all account forms load the branded layout and touch-sized controls', async ({ page }) => {
  for (const route of ['/login', '/signup', '/verify-email', '/forgot-password', '/reset-password']) {
    await page.goto(route)
    const form = page.getByRole('main')
    await expect(form, route).toHaveCSS('border-top-width', '4px')
    await expect(form.locator('.account-form button[type=submit]'), route).toHaveCSS('min-height', '44px')
    await expect(form.getByRole('navigation', { name: 'Account options' }), route).toHaveCSS('display', 'grid')
  }
})

test('sample comparisons and role projects are interactive and keyboard accessible', async ({ page }) => {
  await page.goto('/services/resume-enhancer')
  const comparison = page.getByRole('tablist', { name: 'Resume bullet versions' })
  const original = comparison.getByRole('tab', { name: 'Original' })
  const enhanced = comparison.getByRole('tab', { name: 'Enhanced' })
  await original.focus()
  await page.keyboard.press('ArrowRight')
  await expect(enhanced).toBeFocused()
  await expect(enhanced).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tabpanel', { name: 'Enhanced', exact: true }).getByText(/why it works/i)).toBeVisible()

  const roles = page.getByRole('tablist', { name: 'Role projects' })
  await roles.getByRole('tab', { name: 'Business Analyst' }).click()
  await expect(page.getByRole('tabpanel', { name: 'Business Analyst' })).toContainText('Alder Works')
  await roles.getByRole('tab', { name: 'Software Engineer' }).click()
  await expect(page.getByRole('tabpanel', { name: 'Software Engineer' })).toContainText('transfers')

  await page.goto('/demo')
  const steps = page.getByRole('tablist', { name: 'Product tour stages' })
  await expect(steps.getByRole('tab')).toHaveCount(6)
  await steps.getByRole('tab', { name: /Input/ }).focus()
  await page.keyboard.press('End')
  await expect(steps.getByRole('tab', { name: /Export/ })).toHaveAttribute('aria-selected', 'true')
  for (const [format, signature, contentType] of [
    ['PDF', '%PDF-', 'application/pdf'],
    ['DOCX', 'PK', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ]) {
    const link = page.getByRole('link', { name: `Download sample ${format}` })
    const response = await page.request.get(await link.getAttribute('href'))
    expect(response.ok()).toBe(true)
    expect(response.headers()['content-type']).toContain(contentType)
    expect((await response.body()).subarray(0, signature.length).toString()).toBe(signature)
    const download = page.waitForEvent('download')
    await link.click()
    expect((await download).suggestedFilename()).toBe(`applyrix-sample-resume.${format.toLowerCase()}`)
  }
})

test('mobile FAQ, disclosure, and reduced motion preserve all content', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('#home-headline')).toBeVisible()
  const heroAnimations = await page.locator('#home-headline').evaluate(el => el.getAnimations().length)
  expect(heroAnimations).toBe(0)
  await page.goto('/services/resume-enhancer')
  await page.locator('#alignment-demo').scrollIntoViewIfNeeded()
  await expect(page.locator('#alignment-demo')).toBeVisible()
  await expect(page.locator('#alignment-demo [data-score-entered]')).toHaveCount(0)
  await page.goto('/faq')
  const question = page.locator('main details').first()
  await question.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(question).toHaveAttribute('open', '')
  await expect(question.locator('p').first()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test('sample scores animate and evidence confirmation updates the full analysis report', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/demo')
  const score = page.locator('.ar-demo-score')
  await expect(score).not.toHaveAttribute('data-score-entered', '')
  await score.scrollIntoViewIfNeeded()
  await expect(score).toHaveAttribute('data-score-entered', '')
  await expect(score.locator('.ar-demo-ring-arc').first()).toHaveCSS('animation-name', 'ar-demo-ring-in')
  const control = score.getByRole('checkbox', { name: /include confirmed sample notes/i })
  expect(sampleScores.methodology).toBe('document-alignment-v1')
  const maxima = { skills: 30, experience: 25, keywords: 15, tools: 10, summary: 5, structure: 10, completeness: 5 }
  for (const confirmed of [false, true, false]) {
    await control.setChecked(confirmed)
    const { original, proposed } = sampleScores[confirmed ? 'confirmed' : 'unconfirmed']
    await expect(score.getByRole('status')).toContainText(`Proposed score ${confirmed ? 89 : 45} out of 100`)
    await expect(score.locator('.ar-demo-ring-number')).toHaveText(['45 out of 100', `${confirmed ? 89 : 45} out of 100`])
    await expect(score.locator('.ar-demo-metrics dt')).toHaveCount(Object.keys(maxima).length)
    for (const [key, maximum] of Object.entries(maxima)) {
      expect(proposed.categories[key].maximum).toBe(maximum)
      await expect(score.locator(`[data-category="${key}"] .ar-demo-metric-value`)).toHaveText(
        `Original: ${original.categories[key].points} → , proposed: ${proposed.categories[key].points}/${maximum} out of ${maximum}`,
      )
    }
    await expect(score.locator('.ar-demo-skills section').first().getByRole('listitem')).toHaveText(proposed.present_skills)
    await expect(score.locator('.ar-demo-skills section').last().getByRole('listitem')).toHaveText(
      sampleScores.skills.filter(skill => !proposed.present_skills.includes(skill)),
    )
    await expect(score.locator('.ar-demo-responsibilities li').filter({ hasText: 'Maintain Tableau dashboards' })).toContainText(confirmed ? /Supported$/ : /Not supported$/)
    await expect(score.locator('.ar-demo-suggestions li')).toHaveCount(confirmed ? 3 : 1)
    await expect(score.locator('.ar-demo-suggestions').getByText('Power BI tracker', { exact: true })).toHaveCount(confirmed ? 1 : 0)
  }
})

test('explore a fictional application from discovery through tracking', async ({ page }) => {
  await page.goto('/services/job-application-automation')
  for (const action of ['Use this opportunity', 'Use this version', 'Preview enhancement', 'Review application', 'Continue to approval', 'Approve sample', 'Simulate submission', 'Save sample status']) {
    await page.getByRole('button', { name: new RegExp(action) }).click()
  }
  await expect(page.getByRole('button', { name: /Restart preview/ })).toBeVisible()
  await page.goto('/services/application-tracker')
  await page.getByLabel('Move to stage').selectOption('Offer')
  await expect(page.getByRole('status')).toContainText('Reed & Finch moved to Offer in this preview.')
  await expect(page.locator('.pp-lane', { has: page.getByText('Offer', { exact: true }) })).toContainText('Reed & Finch')
})
