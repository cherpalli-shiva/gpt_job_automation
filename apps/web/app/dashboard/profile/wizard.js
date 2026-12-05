'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../../components/site-icon'
import { uploadResume, validateResumeFile } from '../../../lib/resume-upload'
import OriginalPreview from '../resume-enhancer/original-preview'
import {
  EducationFields, EmploymentFields, Fields, Languages, Preferences, Repeater, Skills, SummaryFields, Targets,
  certificationFields, educationFields, employmentFields, indiaFields, locationFields,
  personalFields, preferencesFields, privateFields, projectFields, skillFields, targetFields, usFields,
} from './fields'
import { AddressFields, AddressSummary, placeFrom } from './reference-controls'

const steps = ['Upload Resume', 'Personal Information', 'Work Experience', 'Education and Certifications',
  'Professional Skills', 'Target Roles', 'Job Preferences', 'Review and Complete']
const root = '/api/career-profile'
const importedGroups = ['employment', 'education', 'certifications', 'projects', 'skills']
const recordKeys = {
  employment: ['company', 'title', 'start'], education: ['institution', 'degree', 'field'],
  certifications: ['name', 'issuer'], projects: ['title'], skills: ['name'],
}

async function request(url, options) {
  const response = await fetch(url, options)
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new Error(data?.detail || 'The profile request could not be completed.')
  return data
}

function post(url, payload) {
  return request(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
}

function mergeProposal(profile, proposal) {
  const fingerprint = (entry, group) => recordKeys[group].map(field =>
    String(entry[field] ?? '').trim().toLowerCase()).join('\n')
  const personal = { ...profile.personal }
  for (const [field, value] of Object.entries(proposal.personal)) {
    if (!personal[field] && value) personal[field] = value
  }
  const next = { ...profile, personal, languages: [...new Set([...(profile.languages ?? []), ...(proposal.languages ?? [])])].slice(0, 40) }
  for (const group of importedGroups) {
    const previous = new Set(profile[group].map(entry => fingerprint(entry, group)))
    const ids = new Set(profile[group].map(entry => entry.id))
    next[group] = [...profile[group], ...proposal[group].filter(entry => {
      const key = fingerprint(entry, group)
      if (ids.has(entry.id) || previous.has(key)) return false
      previous.add(key)
      return true
    })]
  }
  return next
}

function Upload({ resumes, loadResumes, imported, manual, busy, setMessage, hasSource, retry }) {
  const [selected, setSelected] = useState('')
  const [dragging, setDragging] = useState(false)
  const library = resumes ?? []

  function choose(files) {
    const file = files?.length === 1 ? files[0] : null
    const validation = validateResumeFile(file)
    if (validation) setMessage(validation)
    else imported(file)
  }

  return <div className="career-upload">
    <section className="career-upload-option"><Icon name="upload" /><h3>Upload a resume</h3>
      <p>Choose or drop a text-readable PDF or DOCX up to 5 MiB. The original stays in Resume Studio.</p>
      <div className="career-drop" data-dragging={dragging} onDragOver={event => {
        event.preventDefault()
        if (!busy) setDragging(true)
      }} onDragLeave={() => setDragging(false)} onDrop={event => {
        event.preventDefault()
        setDragging(false)
        if (!busy) choose(event.dataTransfer.files)
      }}>
        <label className="career-file-button">
          <Icon name="upload" /> Upload resume
          <input type="file" aria-label="Resume file" disabled={busy}
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={event => {
              if (event.currentTarget.files?.length) choose(event.currentTarget.files)
              event.currentTarget.value = ''
            }} />
        </label>
      </div>
      {retry && <button type="button" className="career-secondary" disabled={busy} onClick={retry}>Retry upload</button>}
    </section>
    <section className="career-upload-option"><Icon name="document" /><h3>Use a saved resume</h3>
      <label>Resume Studio documents<select value={selected} onChange={event => setSelected(event.target.value)}>
        <option value="">{resumes === null ? 'Loading resumes…' : 'Choose a resume'}</option>
        {library.map(resume => <option key={resume.id} value={resume.id}>{resume.title}</option>)}
      </select></label>
      {library.length === 0 && resumes !== null && <p>No resumes in Studio yet.</p>}
      <button type="button" className="career-secondary" disabled={busy || !selected}
        onClick={() => imported(selected)}>Use this resume</button>
      {resumes === null && <button type="button" className="career-secondary" disabled={busy} onClick={loadResumes}>Reload resumes</button>}
    </section>
    <button type="button" className="career-secondary career-manual" disabled={busy} onClick={manual}>
      {hasSource ? 'Continue with this resume' : 'Continue without a resume'}</button>
  </div>
}

function SourcePreview({ source, proposal, loading }) {
  return <aside className="career-source" aria-label="Resume source">
    <div className="career-source-header"><Icon name="document" /><h3>Resume source</h3></div>
    <p>Studio version {source.version} · Your original stays intact.</p>
    <OriginalPreview key={source.resume_id} resumeId={source.resume_id} />
    {loading && <p role="status">Loading the source text…</p>}
    {proposal?.warnings.length > 0 && <ul className="career-source-warnings">
      {proposal.warnings.map(item => <li key={item}>{item}</li>)}</ul>}
    {proposal?.sections.length > 0 && <div className="career-source-text" tabIndex={0} aria-label="Extracted source text">
      {proposal.sections.map((section, index) => <section key={index}>
        <h4>{section.heading}</h4><p>{section.text}</p>
      </section>)}
    </div>}
    {!proposal && !loading && <p>The saved source may be unavailable. You can still edit the draft.</p>}
  </aside>
}

function ReviewGroup({ title, step, navigate, children }) {
  return <section className="career-review-group">
    <div className="career-review-heading"><h3>{title}</h3>
      <button className="career-secondary" type="button" onClick={() => navigate(step)} aria-label={'Edit ' + title.toLowerCase()}>Edit</button>
    </div>{children}
  </section>
}

function ReviewRecords({ items, fields, name, bullets }) {
  return items.length ? items.map((item, index) => <details className="career-record" key={item.id} open>
    <summary>{item.title || item.name || item.company || item.institution || item.city || name + ' ' + (index + 1)}</summary>
    <div className="career-record-body">
      {fields.length > 0 && <SummaryFields fields={fields} data={item} />}
      {(item.address || item.location || item.city) && <AddressSummary value={placeFrom(item)} previous={item.location} />}
      {bullets && ['responsibilities', 'achievements'].filter(key => item[key]?.length).map(key =>
        <section key={key}><h4>{key === 'responsibilities' ? 'Responsibilities' : 'Achievements'}</h4>
          <ul>{item[key].map(bullet => <li key={bullet.id}>{bullet.text}</li>)}</ul></section>)}
    </div>
  </details>) : <p>No {name.toLowerCase()} added.</p>
}

function missingFields(profile) {
  return [
    ['First name', profile.personal.first_name?.trim(), 2],
    ['Last name', profile.personal.last_name?.trim(), 2],
    ['Contact email', profile.personal.contact_email?.trim(), 2],
    ['Primary target role', profile.targets.roles.find(role => role.id === profile.targets.primary_id)?.title?.trim(), 6],
    ['Preferred job market', profile.preferences.market, 7],
  ].filter(([, value]) => !value)
}

function Review({ profile, navigate, confirmed, setConfirmed }) {
  const missing = missingFields(profile)
  const targets = profile.targets
  return <>
    <div className="career-review-progress">
      <p><strong>{100 - missing.length * 20}% complete</strong></p>
      {missing.length > 0 && <ul>{missing.map(([label, , step]) => <li key={label}>
        <button type="button" className="career-secondary" onClick={() => navigate(step)}>Add {label.toLowerCase()}</button>
      </li>)}</ul>}
    </div>
    <ReviewGroup title="Personal information" step={2} navigate={navigate}>
      <SummaryFields fields={[...personalFields, ...privateFields]} data={profile.personal} />
      <AddressSummary value={placeFrom(profile.personal)} />
    </ReviewGroup>
    <ReviewGroup title="Work experience" step={3} navigate={navigate}>
      <ReviewRecords items={profile.employment} fields={employmentFields} name="Employment records" bullets />
    </ReviewGroup>
    <ReviewGroup title="Education, certifications and projects" step={4} navigate={navigate}>
      <ReviewRecords items={profile.education} fields={[[ 'institution', 'Institution' ], ...educationFields]} name="Education records" />
      <ReviewRecords items={profile.certifications} fields={certificationFields} name="Certifications" />
      <ReviewRecords items={profile.projects} fields={projectFields} name="Projects" />
    </ReviewGroup>
    <ReviewGroup title="Professional skills" step={5} navigate={navigate}>
      <ReviewRecords items={profile.skills} fields={skillFields} name="Skills" />
      {profile.languages?.length > 0 && <p><strong>Spoken languages</strong> {profile.languages.join(', ')}</p>}
    </ReviewGroup>
    <ReviewGroup title="Target roles" step={6} navigate={navigate}>
      {targets.roles.length > 0 && <ul>{targets.roles.map(role =>
        <li key={role.id}>{role.title}{role.id === targets.primary_id && ' · Primary'}</li>)}</ul>}
      <SummaryFields fields={targetFields} data={targets} />
    </ReviewGroup>
    <ReviewGroup title="Job preferences" step={7} navigate={navigate}>
      <SummaryFields fields={preferencesFields} data={profile.preferences} />
      <ReviewRecords items={profile.preferences.locations} fields={locationFields} name="Preferred locations" />
      <h4>United States</h4><SummaryFields fields={usFields} data={profile.preferences.us} />
      <h4>India</h4><SummaryFields fields={indiaFields} data={profile.preferences.india} />
    </ReviewGroup>
    <label className="career-check career-confirm"><input type="checkbox" checked={confirmed}
      onChange={event => setConfirmed(event.target.checked)} />
      I reviewed these details and approve this version of my shared profile.
    </label>
  </>
}

export default function CareerWizard({ destination }) {
  const [saved, setSaved] = useState(null)
  const [profile, setProfile] = useState(null)
  const [step, setStep] = useState(1)
  const [source, setSource] = useState(null)
  const [proposal, setProposal] = useState(null)
  const [sourceLoading, setSourceLoading] = useState(false)
  const [resumes, setResumes] = useState(null)
  const [busy, setBusy] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(null)
  const [progress, setProgress] = useState(null)
  const heading = useRef(null)

  const hydrate = useCallback(data => {
    setSaved(data)
    setProfile(data.profile)
    setSource(data.source)
    setStep(data.step)
    setConfirmed(false)
  }, [])

  const load = useCallback(async () => {
    setBusy(true)
    setError('')
    try { hydrate(await request(root)) }
    catch (error) { setError(error.message) }
    finally { setBusy(false) }
  }, [hydrate])

  const loadResumes = useCallback(async () => {
    try { setResumes(await request('/api/documents')) }
    catch (error) { setError(error.message) }
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => { if (step === 1 && resumes === null && profile) loadResumes() }, [step, profile, resumes, loadResumes])
  useEffect(() => {
    if (!source) return
    if (proposal?.source.resume_id === source.resume_id && proposal.source.version === source.version) {
      setSourceLoading(false)
      return
    }
    const controller = new AbortController()
    setSourceLoading(true)
    request(root + '/import', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(source), signal: controller.signal,
    }).then(result => { if (!controller.signal.aborted) setProposal(result) })
      .catch(() => { if (!controller.signal.aborted) setProposal(null) })
      .finally(() => { if (!controller.signal.aborted) setSourceLoading(false) })
    return () => controller.abort()
  }, [source?.resume_id, source?.version])

  function navigate(next) {
    setStep(next)
    setConfirmed(false)
    setError('')
    requestAnimationFrame(() => heading.current?.focus())
  }

  function change(key, value) { setProfile(current => ({ ...current, [key]: value })); setConfirmed(false) }

  async function importDocument(selection) {
    if (busy) return
    setBusy(true)
    setError('')
    setRetry(null)
    const file = typeof selection === 'object' && 'size' in selection ? selection : null
    let payload = typeof selection === 'string' ? { resume_id: selection } : selection
    setProgress(file ? 0 : null)
    setNotice(file ? 'Uploading resume…' : 'Extracting candidate details…')
    try {
      if (file) {
        const resume = await uploadResume(file, setProgress, () => {
          setProgress(null)
          setNotice('Upload received. Parsing the document…')
        })
        payload = { resume_id: resume.id, version: resume.version.number }
        loadResumes()
      }
      setNotice('Extracting candidate details…')
      const imported = await post(root + '/import', payload)
      setProfile(current => mergeProposal(current, imported.profile))
      setSource(imported.source)
      setProposal(imported)
      setConfirmed(false)
      setNotice('Resume details added to this draft. Review all extracted details before confirming.')
    } catch (error) {
      setNotice('')
      setError(error.message)
      setRetry(file && !('resume_id' in payload) ? file : payload)
    } finally {
      setProgress(null)
      setBusy(false)
    }
  }

  async function save(next, complete = false) {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const data = await post(root + (complete ? '/complete' : '/draft'), {
        revision: saved.revision, step: next, profile, source,
      })
      hydrate(data)
      if (complete) window.location.assign(destination)
      else {
        setNotice('Draft saved.')
        if (next !== step) requestAnimationFrame(() => heading.current?.focus())
      }
    } catch (error) { setError(error.message) }
    finally { setBusy(false) }
  }

  if (!profile) return <div className="career-panel">
    {error ? <><p role="alert">{error}</p><button type="button" onClick={load}>Retry loading profile</button></>
      : <p role="status">Loading candidate profile…</p>}
  </div>

  const showSource = source && (step === 1 || step === 2 || step === 3 || step === 4 || step === 8)
  const missing = missingFields(profile)
  const imported = proposal?.profile

  return <>
    <div className="career-progress">
      <p>{saved.approved_revision ? 'Approved profile' : 'Candidate onboarding'} <span>Step {step} of 8</span></p>
      <progress value={step} max={steps.length} aria-label="Onboarding progress" />
      <ol aria-label="Profile steps">
        {steps.map((name, index) => <li key={name}>
          <button className="career-step" type="button" aria-current={index === step - 1 ? 'step' : undefined}
            disabled={busy} onClick={() => navigate(index + 1)}><span>{index + 1}</span>{name}</button>
        </li>)}
      </ol>
    </div>
    <div className={'career-layout' + (showSource ? ' has-source' : '')}>
      <div className="career-panel" aria-busy={busy}>
        <h2 ref={heading} tabIndex={-1}>{steps[step - 1]}</h2>
        <div className="career-feedback">
          {notice && <p role="status">{notice}</p>}
          {progress !== null && <progress className="career-upload-progress" value={progress} max={100} aria-label="Resume upload progress" />}
          {error && <p role="alert">{error}</p>}
        </div>
        {error.includes('another session') && <button type="button" className="career-secondary" onClick={load}>
          Discard unsaved edits and reload
        </button>}
        <form onSubmit={event => {
          event.preventDefault()
          if (step < 8) save(step + 1)
          else if (confirmed && missing.length === 0) save(8, true)
        }}>
          <fieldset className="career-step-fields" disabled={busy}>
            {step === 1 && <Upload resumes={resumes} loadResumes={loadResumes} imported={importDocument}
              manual={() => save(2)} busy={busy} setMessage={setError} hasSource={Boolean(source)}
              retry={retry ? () => importDocument(retry) : null} />}
            {step === 2 && <>
              <p>Your application email can differ from the email you use to sign in.</p>
              <Fields fields={personalFields} data={profile.personal} source={imported?.personal} onChange={value => change('personal', value)} />
              <AddressFields label="Personal address (optional)" address={placeFrom(profile.personal)}
                change={address => change('personal', { ...profile.personal, address })} />
              <details className="career-record"><summary>Optional private details</summary>
                <div className="career-record-body">
                  <p>Date of birth and detailed address stay private and are excluded from matching.</p>
                  <Fields fields={privateFields} data={profile.personal} onChange={value => change('personal', value)} />
                </div>
              </details>
            </>}
            {step === 3 && <>
              <p>Dates with a known month count toward total experience. Overlapping months count once.</p>
              <p>Saved experience <strong>{Math.floor(saved.experience_months / 12)} years, {saved.experience_months % 12} months</strong></p>
              <EmploymentFields data={profile.employment} source={imported?.employment} onChange={value => change('employment', value)} />
            </>}
            {step === 4 && <>
              <h3>Education</h3><EducationFields items={profile.education} source={imported?.education}
                matches={proposal?.institution_matches}
                onChange={value => change('education', value)} />
              <h3>Certifications</h3><Repeater label="Certification" titleKey="name" items={profile.certifications}
                fields={certificationFields} source={imported?.certifications} limit={80} onChange={value => change('certifications', value)} />
              <h3>Projects</h3><Repeater label="Project" titleKey="title" items={profile.projects}
                fields={projectFields} source={imported?.projects} limit={80} onChange={value => change('projects', value)} />
            </>}
            {step === 5 && <>
              <Skills items={profile.skills} source={imported?.skills} onChange={value => change('skills', value)} />
              <Languages items={profile.languages ?? []} onChange={value => change('languages', value)} />
            </>}
            {step === 6 && <Targets data={profile.targets} suggestions={saved.suggested_roles} change={value => change('targets', value)} />}
            {step === 7 && <Preferences data={profile.preferences} change={value => change('preferences', value)} />}
            {step === 8 && <Review profile={profile} navigate={navigate} confirmed={confirmed} setConfirmed={setConfirmed} />}
          </fieldset>
          <div className="career-footer">
            <button type="button" className="career-secondary" onClick={() => navigate(step - 1)} disabled={busy || step === 1}>Back</button>
            <button type="button" className="career-secondary" onClick={() => save(step)} disabled={busy}>Save draft</button>
            <button type="submit" disabled={busy || (step === 8 && (!confirmed || missing.length > 0))}>
              {busy ? 'Working…' : step === 8 ? 'Confirm and complete' : 'Save and continue'}</button>
          </div>
        </form>
      </div>
      {showSource && <SourcePreview source={source} proposal={proposal} loading={sourceLoading} />}
    </div>
  </>
}
