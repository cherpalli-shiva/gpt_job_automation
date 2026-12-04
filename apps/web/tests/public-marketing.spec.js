import { expect, test } from '@playwright/test'
import robots from '../app/robots'
import sitemap from '../app/sitemap'
import { pageMetadata } from '../lib/public-metadata'

const publicPaths = [
  '/', '/services', '/services/resume-enhancer', '/features', '/how-it-works', '/product-tour',
  '/demo', '/pricing', '/about', '/contact', '/faq', '/help', '/resources', '/blog',
  '/privacy', '/terms', '/login', '/signup', '/forgot-password',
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
  expect((await request.get('/services/job-automation')).status()).toBe(404)
  expect((await request.get('/services/email-automation')).status()).toBe(404)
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

    for (const route of ['/', '/product-tour', '/demo']) {
      await page.goto(route)
      const panels = page.locator('.ar-demo-tour-panel')
      await expect(panels).toHaveCount(6)
      for (const panel of await panels.all()) await expect(panel).toBeVisible()
      await expect(page.getByRole('link', { name: /download sample/i })).toBeVisible()
    }
  })
})

test('all account forms load the branded layout and touch-sized controls', async ({ page }) => {
  for (const route of ['/login', '/signup', '/forgot-password', '/reset-password']) {
    await page.goto(route)
    const form = page.getByRole('main')
    await expect(form, route).toHaveCSS('border-top-width', '4px')
    await expect(form.getByRole('button'), route).toHaveCSS('min-height', '44px')
    await expect(form.getByRole('navigation', { name: 'Account options' }), route).toHaveCSS('display', 'grid')
  }
})

test('sample comparisons and role projects are interactive and keyboard accessible', async ({ page }) => {
  await page.goto('/')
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

  await page.getByRole('link', { name: 'Take the product tour', exact: true }).first().click()
  const steps = page.getByRole('tablist', { name: 'Product tour stages' })
  await expect(steps.getByRole('tab')).toHaveCount(6)
  await steps.getByRole('tab', { name: /Input/ }).focus()
  await page.keyboard.press('End')
  await expect(steps.getByRole('tab', { name: /Export/ })).toHaveAttribute('aria-selected', 'true')
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: /download sample/i }).click()
  expect((await download).suggestedFilename()).toMatch(/applyrix.*\.(txt|pdf|docx)$/i)
})

test('mobile FAQ, disclosure, and reduced motion preserve all content', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('#home-headline')).toBeVisible()
  const heroAnimations = await page.locator('#home-headline').evaluate(el => el.getAnimations().length)
  expect(heroAnimations).toBe(0)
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

test('sample scores animate on entry and evidence confirmation updates coverage', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/demo')
  const score = page.locator('.ar-demo-score')
  await expect(score).not.toHaveAttribute('data-score-entered', '')
  await score.scrollIntoViewIfNeeded()
  await expect(score).toHaveAttribute('data-score-entered', '')
  await expect(score.getByText('Dashboard ownership and KPI definition need more context.', { exact: false })).toBeVisible()
  await score.getByRole('checkbox', { name: /include confirmed sample notes/i }).check()
  await expect(score.getByText(/dashboard ownership, KPI definition, and stakeholder briefings/i)).toBeVisible()
})
