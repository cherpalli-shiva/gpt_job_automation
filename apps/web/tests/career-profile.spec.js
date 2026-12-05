import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'
import { sampleDocument } from './fixture-document.js'

const fixture = [
  {heading: 'Header', text: 'Name: Kelly Fiction\nHeadline: Analytics Specialist\nkelly@example.test'},
  {heading: 'Professional Summary', text: 'Builds operational dashboards for internal reporting.'},
  {heading: 'Experience', text: 'Employer: Fictional Harbor\nJob title: Data Analyst\nJan 2021 - Mar 2023\n- Built weekly reports.\nEmployer: Fictional Elm\nJob title: Analytics Engineer\nJan 2023 - Jan 2024\n- Maintained reporting models.'},
  {heading: 'Education', text: 'University: Fictional Institute\nDegree: BSc Statistics\nUniversity: Fictional College\nDegree: MSc Analytics'},
  {heading: 'Skills', text: 'Databases: PostgreSQL, Postgres, SQL Server\nPower BI'},
  {heading: 'Projects', text: 'Project: Service Dashboard\nDescription: Built an internal reporting page.'},
]
const discovery = '/dashboard/career/job-discovery'
const automation = '/dashboard/career/job-application-automation'
const origin = 'http://127.0.0.1:3110'

function resetSyntheticProfile() {
  const service = process.env.APPLYRIX_TEST_SERVICE_DIR || '../../services/resume-enhancer'
  const db = process.env.APPLYRIX_BROWSER_DATABASE_URL
  if (!db) throw new Error('A disposable browser database is required.')
  execFileSync('.venv/bin/python', ['-c', `
from storage import database
from sqlalchemy import text
with database().begin() as conn:
    conn.execute(text("DELETE FROM career_profiles WHERE owner='playwright-customer'"))
`], {cwd: service, env: { ...process.env, DATABASE_URL: db }})
}

test.describe.configure({ mode: 'serial' })
test.beforeEach(resetSyntheticProfile)
test.afterEach(resetSyntheticProfile)

async function signIn(page, path) {
  await page.goto(path)
  await expect(page).toHaveURL(/\/login\?next=/)
  await page.getByLabel('Email').fill('fixture@example.test')
  await page.getByLabel('Password', {exact: true}).fill('fixture-password')
  await page.getByRole('button', {name: 'Sign in', exact: true}).click()
}

function goStep(page, name) {
  return page.getByRole('list', {name: 'Profile steps'}).getByRole('button', {name}).click()
}

async function assertNoOverflow(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

async function chooseTarget(page, title) {
  await goStep(page, '6 Target Roles')
  await page.getByRole('button', {name: 'Add target role'}).click()
  await page.getByLabel('Target job title').fill(title)
  await page.getByLabel('Primary target role').selectOption({label: title})
}

async function confirm(page) {
  await goStep(page, '8 Review and Complete')
  await expect(page.getByText('100% complete', {exact: true})).toBeVisible()
  await page.getByLabel('I reviewed these details', {exact: false}).check()
  await page.getByRole('button', {name: 'Confirm and complete'}).click()
}

test('desktop resume intake pre-fills a draft and unlocks both planned service entries', async ({ page }) => {
  await page.setViewportSize({width: 1440, height: 920})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await signIn(page, discovery)
  await expect(page).toHaveURL(/\/dashboard\/profile\?next=/)
  await page.getByLabel('Resume file').setInputFiles({name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('bad')})
  await expect(page.locator('.career-feedback').getByRole('alert')).toContainText('Only PDF and DOCX')
  const data = sampleDocument(fixture)
  await page.getByLabel('Resume file').setInputFiles({name: 'Career onboarding.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: data})
  await expect(page.getByRole('status').filter({hasText: 'Resume details added'})).toBeVisible()
  await expect(page.getByRole('link', {name: 'Download original file'})).toBeVisible()
  const documentPath = (await page.getByRole('link', {name: 'Download original file'}).getAttribute('href')).replace(/\/original$/, '')
  try {
    await page.getByRole('button', {name: 'Save and continue'}).click()
    await expect(page.getByLabel('First name')).toHaveValue('Kelly')
    await page.reload()
    await expect(page.getByLabel('First name')).toHaveValue('Kelly')
    await expect(page.getByText('Extracted from resume', {exact: true}).first()).toBeVisible()
    await page.getByLabel('First name').fill('Kelsey')
    await expect(page.getByText('Edited after import')).toBeVisible()
    await goStep(page, '3 Work Experience')
    await expect(page.getByLabel('Company name')).toHaveCount(2)
    await goStep(page, '4 Education and Certifications')
    await expect(page.getByLabel('University or institution')).toHaveCount(2)
    await goStep(page, '5 Professional Skills')
    await expect(page.locator('.career-skills summary')).toHaveText(['PostgreSQL', 'SQL Server', 'Power BI'])
    await chooseTarget(page, 'Analytics Engineer')
    await goStep(page, '7 Job Preferences')
    await page.getByLabel('Preferred job market').selectOption('US')
    await page.getByLabel('Expected annual salary in USD').fill('110000')
    await page.getByLabel('Preferred job market').selectOption('IN')
    await page.getByLabel('Expected annual CTC in INR').fill('2400000')
    await expect(page.getByText('Expected CTC 24 LPA.')).toBeVisible()
    await page.getByLabel('Preferred job market').selectOption('US')
    await expect(page.getByLabel('Expected annual salary in USD')).toHaveValue('110000')
    await goStep(page, '8 Review and Complete')
    await expect(page.getByRole('complementary', {name: 'Resume source'})).toBeVisible()
    await expect(page.locator('.career-source-text')).toContainText('Fictional Harbor')
    for (const width of [1024, 1440]) {
      await page.setViewportSize({width, height: 920})
      await assertNoOverflow(page)
    }
    if (process.env.APPLYRIX_CAREER_SCREENSHOTS) {
      await page.screenshot({path: process.env.APPLYRIX_CAREER_SCREENSHOTS + '/candidate-review.png'})
    }
    await confirm(page)
    await expect(page).toHaveURL(discovery)
    await expect(page.getByText('Your shared candidate profile is ready.')).toBeVisible()
    await page.goto(automation)
    await expect(page).toHaveURL(automation)
    await expect(page.getByText('Your shared candidate profile is ready.')).toBeVisible()
    const approved = await (await page.request.get('/api/career-profile/professional')).json()
    expect(approved.primary_role).toBe('Analytics Engineer')
    expect(approved.expected_compensation.yearly_amount).toBe(110000)
    const original = await page.request.get(documentPath + '/original')
    expect((await original.body()).equals(data)).toBe(true)
    expect(errors).toEqual([])
  } finally {
    await page.request.delete(documentPath, {headers: {Origin: origin}})
  }
})

test('mobile manual onboarding resumes a draft and can later select a Studio PDF without overwriting names', async ({ page }) => {
  await page.setViewportSize({width: 375, height: 875})
  await signIn(page, automation)
  await expect(page).toHaveURL(/\/dashboard\/profile\?next=/)
  await page.getByRole('button', {name: 'Continue without a resume'}).click()
  await page.getByLabel('First name').fill('Jordan')
  await page.getByLabel('Last name').fill('Fiction')
  await page.getByLabel('Application contact email').fill('jordan@example.test')
  await page.getByRole('button', {name: 'Save draft'}).click()
  await expect(page.getByRole('status').filter({hasText: 'Draft saved'})).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('First name')).toHaveValue('Jordan')
  await chooseTarget(page, 'Operations Analyst')
  await goStep(page, '7 Job Preferences')
  await page.getByLabel('Preferred job market').selectOption('IN')
  await page.getByLabel('Expected annual CTC in INR').fill('1800000')
  await assertNoOverflow(page)
  if (process.env.APPLYRIX_CAREER_SCREENSHOTS) {
    await page.getByRole('heading', {name: 'Job Preferences', exact: true}).scrollIntoViewIfNeeded()
    await page.screenshot({path: process.env.APPLYRIX_CAREER_SCREENSHOTS + '/candidate-mobile.png'})
  }
  await page.setViewportSize({width: 768, height: 875})
  await assertNoOverflow(page)
  await confirm(page)
  await expect(page).toHaveURL(automation)

  const uploaded = await page.request.post('/api/documents', {data: sampleDocument(fixture, 'pdf'), headers: {
    Origin: origin, 'X-Resume-Title': 'Existing studio PDF', 'Content-Type': 'application/pdf',
  }})
  expect(uploaded.status()).toBe(201)
  const resume = await uploaded.json()
  try {
    await page.goto('/dashboard/profile')
    await goStep(page, '1 Upload Resume')
    await page.getByLabel('Resume Studio documents').selectOption(resume.id)
    await page.getByRole('button', {name: 'Use this resume'}).click()
    await expect(page.getByRole('status').filter({hasText: 'Resume details added'})).toBeVisible()
    await page.getByRole('button', {name: 'Preview original file'}).click()
    await expect(page.locator('iframe[title="Original PDF preview"]')).toBeVisible()
    await goStep(page, '2 Personal Information')
    await expect(page.getByLabel('First name')).toHaveValue('Jordan')
    await expect(page.getByLabel('Professional headline')).toHaveValue('Analytics Specialist')
    await page.getByRole('button', {name: 'Save draft'}).click()
    await expect(page.getByRole('status').filter({hasText: 'Draft saved'})).toBeVisible()
    const profile = await (await page.request.get('/api/career-profile')).json()
    expect(profile.approved_revision).toBeLessThan(profile.revision)
    await page.goto(discovery)
    await expect(page).toHaveURL(discovery)
  } finally {
    await page.request.delete('/api/documents/' + resume.id, {headers: {Origin: origin}})
  }
})

test('structured addresses and directory education persist without losing manual entries or date precision', async ({page}) => {
  await page.setViewportSize({width: 1440, height: 900})
  await signIn(page, '/dashboard/profile')
  await page.getByRole('button', {name: 'Continue without a resume'}).click()
  const address = page.getByRole('group', {name: 'Personal address (optional)'})
  async function choose(parent, name, query, option) {
    await parent.getByLabel(name, {exact: true}).fill(query)
    await page.getByRole('option', {name: option, exact: typeof option === 'string'}).click()
  }

  await choose(address, 'Country', 'United States', 'United States')
  await choose(address, 'State / Province', 'Massachusetts', 'Massachusetts')
  await choose(address, 'City', 'Cambridge', 'Cambridge')
  await address.getByLabel('ZIP / Postal / PIN code').fill('12')
  await expect(address.getByText('Enter a 5-digit ZIP code or ZIP+4.')).toBeVisible()
  await address.getByLabel('ZIP / Postal / PIN code').fill('02139')
  await page.getByRole('button', {name: 'Save draft'}).click()
  await expect(page.getByRole('status').filter({hasText: 'Draft saved'})).toBeVisible()

  await choose(address, 'Country', 'India', 'India')
  await expect(address.getByLabel('State / Province')).toHaveValue('')
  await expect(address.getByLabel('City', {exact: true})).toHaveValue('')
  await expect(address.getByLabel('ZIP / Postal / PIN code')).toHaveValue('')
  await choose(address, 'State / Province', 'Maharashtra', 'Maharashtra')
  await choose(address, 'City', 'Mumbai', 'Mumbai')
  await address.getByLabel('ZIP / Postal / PIN code').fill('400001')
  await goStep(page, '4 Education and Certifications')

  await page.getByRole('button', {name: 'Add education', exact: true}).click()
  const details = page.locator('.career-list .career-record')
  const first = details.nth(0)
  const institution = first.getByRole('group', {name: 'Institution address'})
  await choose(institution, 'Country', 'United States', 'United States')
  await choose(institution, 'State / Province', 'Massachusetts', 'Massachusetts')
  await choose(first, 'University or institution', 'MIT', /Massachusetts Institute of Technology.*Cambridge/)
  await expect(institution.getByLabel('City', {exact: true})).toHaveValue('Cambridge')
  await expect(institution.getByLabel('ZIP / Postal / PIN code')).toHaveValue('02139-4301')
  await expect(institution.getByLabel('Street address', {exact: true})).not.toHaveValue('')
  await institution.getByLabel('Street address', {exact: true}).fill('Candidate-confirmed campus address')
  await first.getByLabel('Degree or course').fill('Interdisciplinary Studies')
  await first.getByLabel('Field of study').fill('Custom Urban Analytics')
  await first.getByRole('combobox', {name: 'Start date year'}).selectOption('2021')

  await page.getByRole('button', {name: 'Add education', exact: true}).click()
  const second = details.nth(1)
  const india = second.getByRole('group', {name: 'Institution address'})
  await choose(india, 'Country', 'India', 'India')
  await choose(india, 'State / Province', 'Maharashtra', 'Maharashtra')
  await choose(second, 'University or institution', 'IIT Bombay', /Indian Institute of Technology Bombay.*Mumbai.*ROR/)
  await expect(india.getByLabel('City', {exact: true})).toHaveValue('Mumbai')
  await expect(india.getByLabel('ZIP / Postal / PIN code')).toHaveValue('')

  await page.getByRole('button', {name: 'Add education', exact: true}).click()
  const third = details.nth(2)
  await third.getByLabel('University or institution').fill('Fictional Manual College')
  await page.getByRole('option', {name: 'Other — Add institution manually'}).click()
  await third.getByRole('combobox', {name: 'End date year'}).selectOption('2024')
  await page.getByRole('button', {name: 'Save draft'}).click()
  await expect(page.getByRole('status').filter({hasText: 'Draft saved'})).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('University or institution')).toHaveCount(3)
  const draft = await (await page.request.get('/api/career-profile')).json()
  expect(draft.profile.personal.address).toMatchObject({country_code: 'IN', region_code: 'IN.16', city: 'Mumbai', postal_code: '400001'})
  expect(draft.profile.education[0]).toMatchObject({institution_id: 'ipeds:166683', start: '2021',
    degree: 'Interdisciplinary Studies', field: 'Custom Urban Analytics', address: {street: 'Candidate-confirmed campus address'}})
  expect(draft.profile.education[1].institution_id).toBe('ror:02qyf5152')
  expect(draft.profile.education[2]).toMatchObject({institution: 'Fictional Manual College', institution_id: null, end: '2024'})
  await assertNoOverflow(page)
})
