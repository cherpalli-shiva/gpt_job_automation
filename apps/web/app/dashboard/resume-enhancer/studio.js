'use client'

import { useEffect, useRef, useState } from 'react'
import Icon from '../../components/site-icon'
import OriginalPreview from './original-preview'
import TargetIntake from './target-intake'
import JobTarget from './job-target'

const root = '/api/documents'

async function request(path, options) {
  const response = await fetch(root + path, options)
  if (response.status === 204) return null
  const data = await response.json().catch(() => undefined)
  if (!response.ok || data === undefined) throw new Error(typeof data?.detail === 'string' ? data.detail : 'The document request could not be completed.')
  return data
}

export default function Studio({ intake = false }) {
  const [resumes, setResumes] = useState(null)
  const [active, setActive] = useState(null)
  const [sections, setSections] = useState([])
  const [history, setHistory] = useState([])
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const [importing, setImporting] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [dragging, setDragging] = useState(false)
  const picker = useRef(null)

  useEffect(() => {
    loadResumes().catch(error => setError(error.message))
  }, [])

  async function loadResumes() {
    setResumes(await request(''))
  }

  async function run(work) {
    setWorking(true)
    setStatus('')
    setError('')
    try { await work() } catch (error) { setError(error.message) } finally { setWorking(false) }
  }

  async function open(resume) {
    setActive(resume)
    setSections(resume.version.sections)
    setDirty(false)
    setHistory([])
    if (!intake) setHistory(await request(`/${resume.id}/versions`))
  }

  function dropFile(event) {
    event.preventDefault()
    setDragging(false)
    if (working || dirty) return
    const files = event.dataTransfer.files
    picker.current.files = files.length === 1 && /\.(pdf|docx)$/i.test(files[0].name) ? files : new DataTransfer().files
    setError(picker.current.files.length ? '' : 'Choose one PDF or DOCX file.')
  }

  async function upload(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const title = data.get('title').trim()
    if (!title || /[^ -~]/.test(title)) {
      setStatus('')
      setError('Enter a title using basic Latin characters.')
      return
    }
    const file = data.get('file')
    if (!file.size || file.size > 5 * 1024 * 1024 || !/\.(pdf|docx)$/i.test(file.name)) {
      setStatus('')
      setError('Choose a nonempty PDF or DOCX up to 5 MiB.')
      return
    }
    setImporting(true)
    await run(async () => {
      const resume = await request('', {
        method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-Resume-Title': title },
        body: file,
      })
      form.reset()
      setStatus('Document imported. Review the extracted sections before saving.')
      await Promise.all([open(resume), loadResumes()])
    })
    setImporting(false)
  }

  function update(next) {
    setSections(next)
    setDirty(true)
  }

  function change(index, key, value) {
    update(sections.map((section, position) => position === index ? { ...section, [key]: value } : section))
  }

  function move(index, direction) {
    const reordered = [...sections]
    const target = index + direction
    ;[reordered[index], reordered[target]] = [reordered[target], reordered[index]]
    update(reordered)
  }

  async function write(action, payload) {
    await run(async () => {
      const version = await request(`/${active.id}/${action}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base_version: active.version.number, ...payload }),
      })
      setStatus(`Saved version ${version.number}.`)
      await open({ ...active, version })
    })
  }

  return <>
    <p role="alert">{error}</p>
    <p role="status">{importing ? 'Uploading and parsing your resume…' : working ? 'Loading resume…' : status}</p>
    <div className={intake ? "re-overview re-intake" : undefined}><div className={intake ? "re-source" : "re-overview"}>
      <section className="re-panel" aria-labelledby="resume-upload">
        <h2 id="resume-upload">Start with your resume</h2>
        <form className="account-form" onSubmit={upload}>
          <label>Resume title<input name="title" maxLength={120} required /></label>
          <div className="re-dropzone" data-dragging={dragging}
            onDragOver={event => {
              if (!event.dataTransfer.types.includes('Files')) return
              event.preventDefault()
              if (!working && !dirty) setDragging(true)
            }}
            onDragLeave={event => { if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false) }}
            onDrop={dropFile}>
            <span className="re-icon"><Icon name="upload" /></span>
            <label>PDF or DOCX, up to 5 MiB
              <input ref={picker} name="file" type="file" accept=".pdf,.docx" disabled={working || dirty} required />
            </label>
            <p>{dirty ? 'Save or discard the draft before starting another resume.' : 'Choose a file or drop it here.'}</p>
          </div>
          <button disabled={working || dirty}>Import resume</button>
        </form>
        <p className="re-help">Your original stays separate from the versions you edit.</p>
      </section>
      <section className="re-panel" aria-labelledby="resume-library">
        <h2 id="resume-library">Saved resumes</h2>
        {resumes === null ? <><p>Resume list is unavailable until it loads.</p>
          {error && <button className="text-button" disabled={working || dirty} onClick={() => run(loadResumes)}>Retry loading resumes</button>}
        </> : resumes.length === 0 ? <p>Import a document to start your first resume.</p> :
          <ul className="re-list">{resumes.map(resume => <li key={resume.id}>
            <button className="text-button" aria-current={active?.id === resume.id ? 'true' : undefined}
              disabled={working || dirty} onClick={() => run(async () => open(await request(`/${resume.id}`)))}>{resume.title}</button>
            {resume.created_at && <time dateTime={resume.created_at}>{new Date(resume.created_at).toLocaleDateString()}</time>}
          </li>)}</ul>}
        <p><a href="/dashboard/resume-enhancer/projects">My enhancement projects →</a></p>
      </section>
    {active && intake && <section className="re-panel"><h2>Parsed resume · {active.title}</h2><p className="re-help">Parsed successfully · Version {active.version.number}</p><OriginalPreview key={active.id} resumeId={active.id} /><div className="resume-preview">{sections.map((section,i) => <section key={i}><h3>{section.heading}</h3><p>{section.text}</p></section>)}</div></section>}
    </div>
    {intake && <TargetIntake resume={active} busy={working} />}</div>

    {active && !intake && <section className="re-document">
      <header className="re-document-header">
        <p className="eyebrow">Review imported resume</p>
        <h2>{active.title}</h2>
        <p><span className="re-chip" data-tone={dirty ? 'attention' : 'positive'}>{dirty ? 'Unsaved changes' : `Saved version ${active.version.number}`}</span></p>
        <p>Edit only what reflects your experience. Save a new version to keep changes without modifying the original.</p>
        <div className="re-actions">
          {!dirty && <a className="button" href={`/dashboard/resume-enhancer/projects?resume=${active.id}&version=${active.version.number}`}>Tailor this saved version for a job <span aria-hidden="true">→</span></a>}
          <a href="#resume-target">Set a target role</a><a href="#resume-export">Go to downloads</a>
        </div>
      </header>
      <div className="studio-layout">
        <section className="editor"><h3>Review extracted sections</h3>
          {sections.map((section, index) => <fieldset key={index} disabled={working}>
            <legend>Section {index + 1}</legend>
            <label>Heading<input value={section.heading} maxLength={120} onChange={event => change(index, 'heading', event.target.value)} /></label>
            <label>Content<textarea value={section.text} rows={5} maxLength={30000} onChange={event => change(index, 'text', event.target.value)} /></label>
            <div className="editor-actions">
              <button className="re-quiet" type="button" disabled={!index} onClick={() => move(index, -1)}>Move up</button>
              <button className="re-quiet" type="button" disabled={index === sections.length - 1} onClick={() => move(index, 1)}>Move down</button>
              <button className="re-quiet" type="button" onClick={() => update(sections.filter((_, position) => position !== index))}>Remove</button>
            </div>
          </fieldset>)}
          <div className="editor-actions">
            <button className="re-quiet" disabled={working || sections.length >= 100} onClick={() => update([...sections, { heading: 'New section', text: '' }])}>Add section</button>
            <button disabled={working || !dirty || !sections.length || sections.some(section => !section.heading.trim())} onClick={() => write('versions', { sections })}>Save new version</button>
            {dirty && <button className="re-quiet" disabled={working} onClick={() => { setSections(active.version.sections); setDirty(false) }}>Discard edits</button>}
          </div>
        </section>
        <section className="resume-preview"><h3>Live preview</h3><p>This preview reflects the draft. Downloads use the saved version.</p>
          {sections.map((section, index) => <section key={index}><h4>{section.heading}</h4><p>{section.text}</p></section>)}
        </section>
      </div>
      <JobTarget key={active.id + ':' + active.version.number} resume={active} sections={sections}
        disabled={dirty || working} onApply={(index, value) => change(index, 'text', value)} request={request} />
      <section className="re-panel re-export re-project-stage" id="resume-export" tabIndex={-1} aria-labelledby="resume-export-title">
        <span className="re-icon"><Icon name="download" /></span>
        <h3 id="resume-export-title">Export saved version {active.version.number}</h3>
        <p>{dirty ? 'These downloads do not include your unsaved changes.' : 'Download your reviewed version or retrieve the original file.'}</p>
        <div className="re-actions">
          <a className="button" href={`${root}/${active.id}/versions/${active.version.number}/export/pdf`}>Export saved PDF</a>
          <a className="button" href={`${root}/${active.id}/versions/${active.version.number}/export/docx`}>Export saved DOCX</a>
          <a href={`${root}/${active.id}/original`}>Download original</a>
        </div>
      </section>
      <section className="re-panel">
        <h3>Version history</h3>
        <ul className="re-list">{history.map(({ number, created_at }) => <li key={number}><span>Version {number} · <time dateTime={created_at}>{new Date(created_at).toLocaleDateString()}</time></span>
          {number !== active.version.number && <button className="text-button" disabled={working || dirty} onClick={() => write('restore', { target_version: number })}>Restore as new version</button>}
        </li>)}</ul>
      </section>
    </section>}
  </>
}
