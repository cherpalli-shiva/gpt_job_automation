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
  await page.getByRole('link', { name: 'Open service' }).click()
  await page.getByLabel('Resume title').fill(title)
  await page.getByLabel('PDF or DOCX').setInputFiles({
    name: 'fixture.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    buffer: original,
  })
  await page.getByRole('button', { name: 'Import resume' }).click()
  await expect(page.getByLabel('Content')).toHaveValue('Python\nSQL')
  try {
    await page.getByLabel('Job title').fill('Analyst')
    await page.getByLabel('Job description', { exact: true }).fill('SQL reporting required.')
    await page.getByLabel('Required phrases').fill('SQL')
    await page.getByRole('button', { name: 'Save target role' }).click()
    await page.getByRole('button', { name: 'Analyze saved version' }).click()
    await expect(page.getByText('Required alignment 100%', { exact: false })).toBeVisible()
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
})
