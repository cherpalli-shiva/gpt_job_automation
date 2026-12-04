import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

function sampleDocument() {
  const service = '../../services/resume-enhancer'
  return execFileSync('.venv/bin/python', ['-c',
    'import sys; from documents import export_document; sys.stdout.buffer.write(export_document([{"heading":"Skills","text":"Python\\nSQL"}],"docx"))',
  ], { cwd: service })
}

test('signed-in customer can import, tailor, export and restore a resume', async ({ page }) => {
  const original = sampleDocument()
  const title = 'Analyst fixture ' + Date.now()
  await page.goto('/dashboard/resume-enhancer')
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Email').fill('fixture@example.test')
  await page.getByLabel('Password', { exact: true }).fill('fixture-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('Secure workspace')).toBeVisible()
  await expect(page.getByText('Signed in', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Open service' }).click()
  await page.getByLabel('Resume title').fill(title)
  await page.getByLabel('PDF or DOCX').setInputFiles({
    name: 'fixture.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    buffer: original,
  })
  await page.getByRole('button', { name: 'Import resume' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted sections' })).toBeVisible()
  await expect(page.getByLabel('Content')).toHaveValue('Python\nSQL')
  try {
    await page.getByLabel('Job title').fill('Analyst')
    await page.getByLabel('Job description', { exact: true }).fill('SQL reporting required.')
    await page.getByLabel('Required phrases').fill('SQL')
    await page.getByRole('button', { name: 'Save target role' }).click()
    await page.getByRole('button', { name: 'Analyze saved version' }).click()
    await expect(page.getByLabel('Required alignment 100%', { exact: true })).toBeVisible()
    await page.getByRole('combobox', { name: 'Section' }).selectOption({ label: 'Skills' })
    await page.getByRole('button', { name: 'Suggest order' }).click()
    await page.getByRole('button', { name: 'Apply to draft' }).click()
    await expect(page.getByLabel('Content')).toHaveValue('SQL\nPython')
    await page.getByRole('button', { name: 'Save new version' }).click()
    await expect(page.getByText('Saved version 2.')).toBeVisible()
    for (const [label, signature] of [['Export saved PDF', '%PDF-'], ['Export saved DOCX', 'PK'], ['Download original', 'PK']]) {
      const downloadEvent = page.waitForEvent('download')
      await page.getByRole('link', { name: label }).click()
      const downloaded = await readFile(await (await downloadEvent).path())
      expect(downloaded.subarray(0, signature.length).toString()).toBe(signature)
      if (label === 'Download original') expect(downloaded.equals(original)).toBe(true)
    }
    await page.reload()
    await page.getByRole('button', { name: title }).click()
    await expect(page.getByLabel('Content')).toHaveValue('SQL\nPython')
    await page.getByRole('button', { name: 'Restore as new version' }).click()
    await expect(page.getByText('Saved version 3.')).toBeVisible()
    await expect(page.getByLabel('Content')).toHaveValue('Python\nSQL')
    if (process.env.APPLYRIX_SCREENSHOTS) {
      await page.screenshot({ path: process.env.APPLYRIX_SCREENSHOTS + '/resume-studio.png', fullPage: true })
    }
  } finally {
    const link = page.getByRole('link', { name: 'Download original' })
    if (!page.isClosed() && await link.count()) {
      const resource = (await link.getAttribute('href')).replace(/\/original$/, '')
      await page.request.delete(resource, { headers: { Origin: 'http://127.0.0.1:3110' } })
    }
  }
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/dashboard/resume-enhancer')
  await expect(page).toHaveURL(/\/login$/)
})

for (const width of [375, 768, 1024, 1440]) {
  test(`project review, save and reopen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/dashboard/resume-enhancer/projects')
    await page.getByLabel('Email').fill('fixture@example.test')
    await page.getByLabel('Password', { exact: true }).fill('fixture-password')
    await page.getByRole('button', { name: 'Sign in' }).click()
    const navigation = page.getByRole('navigation', { name: 'Workspace navigation' })
    const overview = navigation.getByRole('link', { name: 'Overview' })
    if (width <= 768) {
      const menu = page.getByRole('button', { name: 'Workspace menu' })
      await expect(navigation).toBeHidden()
      await menu.click()
      await expect(overview).toHaveAttribute('aria-current', 'page')
      await page.keyboard.press('Escape')
      await expect(menu).toBeFocused()
      await expect(menu).toHaveAttribute('aria-expanded', 'false')
      await menu.click()
      await page.getByRole('heading', { name: 'Your services' }).click()
      await expect(menu).toHaveAttribute('aria-expanded', 'false')
    } else {
      await expect(overview).toHaveAttribute('aria-current', 'page')
    }
    await page.getByRole('link', { name: 'Open service' }).click()
    await page.getByLabel('Resume title').fill('Project master')
    await page.getByLabel('PDF or DOCX').setInputFiles({
      name: 'skills.docx', mimeType: 'application/octet-stream', buffer: sampleDocument(),
    })
    await page.getByRole('button', { name: 'Import resume' }).click()
    const original = await page.getByRole('link', { name: 'Download original' }).getAttribute('href')
    await page.getByRole('link', { name: 'Tailor this saved version for a job' }).click()
    await page.getByLabel('Project name').fill('Analyst application')
    await page.getByRole('checkbox', { name: 'I reviewed version' }).check()
    await page.getByRole('button', { name: 'Create project' }).click()
    await page.getByLabel('Job title').fill('Reporting analyst')
    await page.getByLabel('Company', { exact: true }).fill('Example Company')
    await page.getByLabel('Job description', { exact: true }).fill('Required: SQL\nPreferred: PostgreSQL')
    await page.getByRole('button', { name: 'Save and analyze' }).click()
    await expect(page.getByText('1 of 2 requirements have direct evidence.')).toBeVisible()
    const alignment = page.locator('#project-alignment')
    await expect(alignment.locator('.alignment-metrics > div').first()).toHaveCSS('background-color', 'rgb(234, 243, 255)')
    await expect(alignment.getByText('required · direct')).toHaveCSS('color', 'rgb(22, 116, 81)')
    if (process.env.APPLYRIX_SCREENSHOTS && width === 1440) {
      await alignment.screenshot({ path: process.env.APPLYRIX_SCREENSHOTS + '/alignment-desktop.png' })
    }
    await page.getByRole('button', { name: 'Generate supported changes' }).click()
    await expect(page.locator('.workflow [aria-current="step"]')).toContainText('Compare')
    await expect(page.getByText('Technical focus: SQL.', { exact: true })).toBeVisible()
    await page.locator('article').filter({ has: page.getByRole('heading', { name: 'Summary · pending' }) })
      .getByRole('button', { name: 'Accept', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Summary · accepted' })).toBeVisible()
    await page.getByRole('link', { name: 'Review changes' }).click()
    await expect(page.locator('#project-compare')).toBeFocused()
    const comparison = page.locator('#project-compare .comparison-pair').first()
    await expect(comparison.locator('.resume-preview').last()).toHaveCSS('background-color', 'rgb(241, 251, 249)')
    if (process.env.APPLYRIX_SCREENSHOTS) {
      await page.locator('#project-compare').screenshot({ path: process.env.APPLYRIX_SCREENSHOTS + '/project-compare-' + width + '.png' })
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.getByRole('button', { name: 'Save tailored version' }).click()
    await expect(page.getByRole('link', { name: 'Download PDF' })).toBeVisible()
    await page.getByRole('link', { name: 'Downloads', exact: true }).click()
    await expect(page.locator('#project-downloads')).toBeFocused()
    await page.reload()
    const file = await page.getByRole('link', { name: 'Download DOCX' }).getAttribute('href')
    expect((await page.request.get(file)).headers()['content-type']).toContain('wordprocessingml')
    const projectPath = file.split('/versions/')[0]
    const saved = await (await page.request.get(projectPath)).json()
    const headers = { Origin: 'http://127.0.0.1:3110' }
    expect((await page.request.delete(projectPath + '?revision=' + saved.revision, { headers })).status()).toBe(204)
    expect((await page.request.delete(original.replace('/original', ''), { headers })).status()).toBe(204)
  })
}

test('mobile upload recovers from an invalid file and reviews a dropped document', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 })
  await page.goto('/dashboard/resume-enhancer')
  await page.getByLabel('Email').fill('fixture@example.test')
  await page.getByLabel('Password', { exact: true }).fill('fixture-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.getByRole('link', { name: 'Open service' }).click()
  await page.getByLabel('Resume title').fill('Mobile review fixture')
  await page.getByLabel('PDF or DOCX').setInputFiles({ name: 'bad.pdf', mimeType: 'application/pdf', buffer: Buffer.from('not a PDF') })
  await page.getByRole('button', { name: 'Import resume' }).click()
  await expect(page.locator('main [role="alert"]')).not.toBeEmpty()
  await expect(page.locator('main [role="alert"]')).toHaveCSS('color', 'rgb(163, 40, 50)')
  await expect(page.getByLabel('Resume title')).toHaveValue('Mobile review fixture')

  const file = await page.evaluateHandle(bytes => {
    const data = new DataTransfer()
    data.items.add(new File([new Uint8Array(bytes)], 'synthetic.docx'))
    return data
  }, [...sampleDocument()])
  await page.locator('.re-dropzone').dispatchEvent('dragover', { dataTransfer: file })
  await expect(page.locator('.re-dropzone')).toHaveAttribute('data-dragging', 'true')
  await page.locator('.re-dropzone').dispatchEvent('drop', { dataTransfer: file })
  await expect(page.locator('.re-dropzone')).toHaveAttribute('data-dragging', 'false')
  await page.getByRole('button', { name: 'Import resume' }).click()
  const original = page.getByRole('link', { name: 'Download original' })
  await expect(original).toBeVisible()
  try {
    await page.getByLabel('Content').fill('Synthetic draft with reviewed wording.')
    await expect(page.getByText('Synthetic draft with reviewed wording.', { exact: true }).last()).toBeVisible()
    await expect(page.getByRole('link', { name: 'Tailor this saved version for a job' })).toBeHidden()
    await page.getByRole('link', { name: 'Go to downloads' }).click()
    await expect(page.locator('#resume-export')).toBeFocused()
    await expect(page.getByText('These downloads do not include your unsaved changes.')).toBeVisible()
    await page.getByRole('button', { name: 'Discard edits' }).click()
    await expect(page.getByLabel('Content')).toHaveValue('Python\nSQL')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  } finally {
    await page.request.delete((await original.getAttribute('href')).replace(/\/original$/, ''), {
      headers: { Origin: 'http://127.0.0.1:3110' },
    })
  }
})
