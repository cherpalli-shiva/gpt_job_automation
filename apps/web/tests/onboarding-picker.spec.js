import { expect, test } from '@playwright/test'
import { sampleDocument } from './fixture-document.js'

const origin = 'http://127.0.0.1:3110'
const profile = '/dashboard/profile'
const fixture = [
  {heading: 'Header', text: 'Name: Riley Fiction\nriley@example.test'},
  {heading: 'Education', text: 'University: Massachusetts Institute of Technology\nDegree: BSc'},
]
const docxType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

async function open(page) {
  await page.goto(profile)
  await page.getByLabel('Email').fill('fixture@example.test')
  await page.getByLabel('Password', {exact: true}).fill('fixture-password')
  await page.getByRole('button', {name: 'Sign in', exact: true}).click()
  await page.getByRole('button', {name: '1 Upload Resume'}).click()
}

async function removeOriginal(page) {
  const link = page.getByRole('link', {name: 'Download original file'})
  const href = await link.getAttribute('href')
  if (href) await page.request.delete(href.replace(/\/original$/, ''), {headers: {Origin: origin}})
}

test('native resume picker triggers upload and extraction without a second tap', async ({page, isMobile}) => {
  if (isMobile) await page.setViewportSize({width: 390, height: 844})
  await open(page)
  const chooserPromise = page.waitForEvent('filechooser')
  await page.locator('.career-file-button').click()
  const chooser = await chooserPromise
  expect(chooser.isMultiple()).toBe(false)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const data = sampleDocument(fixture, 'pdf')
  const requested = page.waitForRequest(request => request.url().endsWith('/api/documents') && request.method() === 'POST')
  const response = page.waitForResponse(response => response.url().endsWith('/api/documents') && response.request().method() === 'POST')
  await chooser.setFiles({name: 'phone-picker.pdf', mimeType: 'application/pdf', buffer: data})
  expect((await requested).headers()['x-resume-title']).toBe('phone-picker')
  expect((await response).status()).toBe(201)
  await expect(page.getByRole('status').filter({hasText: 'Resume details added'})).toBeVisible()
  try {
    const href = await page.getByRole('link', {name: 'Download original file'}).getAttribute('href')
    expect(await (await page.request.get(href)).body()).toEqual(data)
    await page.getByRole('button', {name: '4 Education and Certifications'}).click()
    const record = page.locator('details.career-record').filter({hasText: 'Extracted institution: Massachusetts Institute of Technology.'})
    const institution = record.getByLabel('University or institution')
    await expect(institution).toHaveValue('Massachusetts Institute of Technology')
    const directoryReview = record.getByText(/^Review (possible )?directory match(es)?$/)
    await directoryReview.click()
    await expect(record.getByRole('button', {name: /Use Massachusetts Institute of Technology.*Cambridge/})).toBeVisible()
    await directoryReview.click()
    await institution.click()
    await expect(page.getByRole('option', {name: /Massachusetts Institute of Technology.*Cambridge/})).toBeVisible()
    await page.getByRole('heading', {name: 'Education and Certifications'}).click()
    for (const width of isMobile ? [375, 390, 430] : [1440]) {
      await page.setViewportSize({width, height: 920})
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await expect(page.getByRole('combobox', {name: 'Start date year'}).first()).toBeVisible()
    }
    expect(errors).toEqual([])
  } finally {
    await page.getByRole('button', {name: '1 Upload Resume'}).click()
    await removeOriginal(page)
  }
})

test('desktop drop uploads a DOCX and retries a failed network request', async ({page, isMobile}) => {
  test.skip(isMobile, 'Desktop drag-and-drop')
  await page.setViewportSize({width: 1440, height: 920})
  await open(page)
  const payload = sampleDocument(fixture)
  await page.route('**/api/documents', route => route.request().method() === 'POST' ? route.abort() : route.continue())
  const transfer = await page.evaluateHandle(({data, type}) => {
    const value = new DataTransfer()
    value.items.add(new File([new Uint8Array(data)], 'desktop-drop.docx', {type}))
    return value
  }, {data: Array.from(payload), type: docxType})
  await page.locator('.career-drop').dispatchEvent('drop', {dataTransfer: transfer})
  await expect(page.locator('.career-feedback').getByRole('alert')).toContainText('Check your connection')
  await page.unroute('**/api/documents')
  await page.getByRole('button', {name: 'Retry upload'}).click()
  await expect(page.getByRole('status').filter({hasText: 'Resume details added'})).toBeVisible()
  await removeOriginal(page)
})
