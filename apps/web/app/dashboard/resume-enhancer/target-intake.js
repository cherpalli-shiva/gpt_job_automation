'use client'

import { useState } from 'react'
import { projectRequest } from './project-request'

export default function TargetIntake({ resume, busy }) {
  const [pending, setPending] = useState(false)
  const [project, setProject] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  async function submit(event) {
    event.preventDefault()
    if (!resume || pending || project) return
    const { title, company, description } = Object.fromEntries(new FormData(event.currentTarget))
    setPending(true)
    setError('')
    try {
      setMessage('Creating your project…')
      const source = await projectRequest('', 'POST', {
        name: [title.trim(), company.trim()].filter(Boolean).join(' at ').slice(0,120),
        resume_id: resume.id, version: resume.version.number, confirm_evidence: true,
      })
      setProject(source.id)
      setMessage('Matching job requirements to your confirmed evidence…')
      const targeted = await projectRequest('/' + source.id + '/target', 'POST', { revision: source.revision, title, company, description })
      const job = await projectRequest('/' + source.id + '/jobs', 'POST', { revision: targeted.revision, mode: 'targeted' })
      location.assign('/dashboard/resume-enhancer/projects?' + new URLSearchParams({project: source.id, job: job.id}))
    } catch (error) { setMessage(''); setError(error.message); setPending(false) }
  }
  return <section className="re-panel"><h2>Target job</h2><form className="account-form" onSubmit={submit}>
    <fieldset disabled={pending || Boolean(project)}><label>Job title<input name="title" required maxLength={120}/></label>
      <label>Company<input name="company" maxLength={120}/></label>
      <label>Full job description<textarea name="description" required rows={8} maxLength={16000}/></label>
      <label><input type="checkbox" key={resume?.id + ':' + resume?.version.number} required disabled={!resume || busy}/> I reviewed the selected resume and confirm its contents as evidence.</label>
      <button disabled={!resume || busy}>Analyze &amp; Enhance Resume</button>
    </fieldset>
  </form><p role="status">{message}</p>{error && <p role="alert">{error}</p>}{project && <a href={'/dashboard/resume-enhancer/projects?project=' + project}>Continue saved project →</a>}</section>
}
