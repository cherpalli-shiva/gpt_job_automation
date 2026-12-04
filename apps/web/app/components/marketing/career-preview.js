'use client'

import { useState } from 'react'
import './career-preview.css'

const opportunity = { title: 'Analytics Engineer', company: 'Alder Works' }
const stages = ['Saved', 'Preparing', 'Ready to Apply', 'Applied', 'Interview', 'Offer', 'Rejected', 'Withdrawn']
const roles = [
  { ...opportunity, stage: 'Preparing', date: 'May 12', version: 'Analytics v2', next: 'Review the SQL project bullet', interview: 'Unscheduled' },
  { title: 'BI Developer', company: 'Finch Harbor', stage: 'Interview', date: 'May 8', applied: 'May 8', version: 'Reporting v1', next: 'Send a thank-you on May 20', interview: 'Technical screen · May 19' },
  { title: 'Data Analyst', company: 'Cedar Vale', stage: 'Saved', date: 'May 14', version: 'Master v3', next: 'Review the role on May 16', interview: 'Unscheduled' },
]
const journey = [
  ['Discover', 'Save a role worth exploring', 'Alder Works is looking for an analytics engineer to build reporting models.'],
  ['Match', 'Check the fit', 'SQL reporting matches the sample candidate’s experience. Snowflake needs clarification.'],
  ['Enhance', 'Prepare a tailored resume', 'Review a suggested change to the reporting bullet in Analytics v2.'],
  ['Review', 'Check the application', 'The application uses Analytics v2. The candidate reviews the resume and screening answers.'],
  ['Apply', 'Approve the submission', 'The planned supported integration waits for the candidate’s approval.'],
  ['Track', 'Plan the follow-up', 'Keep the resume version, application date and next reminder with the role.'],
]
export function CareerPreview() {
  const [step, setStep] = useState(0)
  return <section className="career-console" aria-label="Job search dashboard preview">
    <header><strong>Opportunity workspace</strong><small>Fictional preview</small></header>
    <div className="career-role"><b aria-hidden="true">AW</b><div><strong>{opportunity.title}</strong><span>{opportunity.company} · Hybrid</span></div></div>
    <div className="career-steps" aria-label="Explore the application workflow">{journey.map(([name], index) =>
      <button key={name} aria-pressed={step === index} onClick={() => setStep(index)}>{name}</button>)}</div>
    <div className="career-meter" aria-hidden="true"><i style={{width: (step + 1) / journey.length * 100 + '%'}} /></div>
    <div className="career-detail" aria-live="polite"><strong>{journey[step][1]}</strong><p>{journey[step][2]}</p></div>
  </section>
}

const preparation = [
  ['Discover a role', 'Save the Analytics Engineer opening at Alder Works.'],
  ['Match experience', 'The sample candidate has documented SQL experience. Snowflake remains an open requirement.'],
  ['Select a resume', 'Choose Analytics v2 from the sample resume library.'],
  ['Tailor the resume', 'Highlight the existing reporting project and preserve the original document.'],
  ['Prepare the application', 'Attach the approved resume and check the required fields.'],
  ['Review answers', 'Confirm the candidate’s SQL experience. Leave unsupported qualifications unclaimed.'],
  ['Approve submission', 'A supported integration would require your approval before sending the application.'],
  ['Track the outcome', 'The fictional application is now in Applied. Its next action is a follow-up reminder.'],
]
export function AutomationPreview() {
  const [step, setStep] = useState(0)
  return <section className="career-console" aria-label="Application preparation demo"><header><strong>Application preparation</strong><small>Fictional preview</small></header>
    <ol className="career-progress">{preparation.map(([title], i) => <li key={title} aria-current={i === step ? 'step' : undefined}>{title}</li>)}</ol>
    <div className="career-detail" aria-live="polite"><strong>{preparation[step][0]}</strong><p>{preparation[step][1]}</p></div>
    <div className="mk-actions"><button disabled={!step} onClick={() => setStep(step - 1)}>Back</button>
      <button onClick={() => setStep((step + 1) % preparation.length)}>{step === 6 ? 'Approve simulated submission' : step === 7 ? 'Restart preview' : 'Continue'}</button></div>
  </section>
}

export function TrackerPreview() {
  const [items, setItems] = useState(roles)
  function move(title, stage) {
    setItems(rows => rows.map(row => row.title === title ? { ...row, stage } : row))
  }
  return <section className="career-console" aria-label="Application tracker demo"><header><strong>Application board</strong><small>Fictional preview</small></header>
    <div className="career-board">{stages.map(stage => <section key={stage}><h3>{stage}</h3>
      {items.filter(item => item.stage === stage).map(item => <article key={item.title}>
        <strong>{item.title}</strong><p>{item.company}</p><small>{item.stage === 'Saved' ? 'Saved' : 'Recorded'} {item.date} · {item.version}</small>
        <p>Application date · {item.applied || 'Unrecorded'}</p><p>Next action · {item.next}</p><p>Interview · {item.interview}</p>
        <label>Move {item.title}<select value={stage} onChange={e => move(item.title, e.target.value)}>{stages.map(s => <option key={s}>{s}</option>)}</select></label>
      </article>)}{!items.some(item => item.stage === stage) && <small>No applications</small>}</section>)}</div>
  </section>
}
