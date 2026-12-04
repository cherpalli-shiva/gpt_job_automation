'use client'

import { useEffect, useState } from 'react'
import JobTarget from './job-target'

const root = '/api/documents'

async function request(path, options) {
  const response = await fetch(root + path, options)
  if (response.status === 204) return null
  const data = await response.json()
  if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'The document request could not be completed.')
  return data
}

export default function Studio() {
  const [resumes, setResumes] = useState(null)
  const [active, setActive] = useState(null)
  const [sections, setSections] = useState([])
  const [history, setHistory] = useState([])
  const [status, setStatus] = useState('')
  const [working, setWorking] = useState(false)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    request('').then(setResumes).catch(error => setStatus(error.message))
  }, [])

  async function run(work) {
    setWorking(true)
    setStatus('')
    try { await work() } catch (error) { setStatus(error.message) } finally { setWorking(false) }
  }

  async function open(resume) {
    setActive(resume)
    setSections(resume.version.sections)
    setDirty(false)
    setHistory(await request(`/${resume.id}/versions`))
  }

  async function upload(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const title = data.get('title').trim()
    if (!title || /[^ -~]/.test(title)) return setStatus('Enter a title using basic Latin characters.')
    await run(async () => {
      const file = data.get('file')
      const resume = await request('', {
        method: 'POST', headers: { 'Content-Type': 'application/octet-stream', 'X-Resume-Title': title },
        body: file,
      })
      form.reset()
      await open(resume)
      setResumes(await request(''))
      setStatus('Document imported. Review the extracted sections before saving.')
    })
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
      await open({ ...active, version })
      setStatus(`Saved version ${version.number}.`)
    })
  }

  return <>
    <p role="status">{working ? 'Working…' : status}</p>
    <form className="account-form" onSubmit={upload}>
      <label>Resume title<input name="title" maxLength={120} required /></label>
      <label>PDF or DOCX, up to 5 MiB<input name="file" type="file" accept=".pdf,.docx" required /></label>
      <button disabled={working || dirty}>Import resume</button>
    </form>
    <p><a href="/dashboard/resume-enhancer/projects">My enhancement projects →</a></p>
    <h2>Saved resumes</h2>
    {resumes === null ? <p>Resume list is unavailable until it loads.</p> : resumes.length === 0 ? <p className="empty-state">Import a document to start your first resume.</p> :
      <ul>{resumes.map(resume => <li key={resume.id}><button className="text-button" disabled={working || dirty} onClick={() => run(async () => open(await request(`/${resume.id}`)))}>{resume.title}</button></li>)}</ul>}
    {active && <>
      <h2>{active.title}</h2>
      {!dirty && <p><a href={`/dashboard/resume-enhancer/projects?resume=${active.id}&version=${active.version.number}`}>Tailor this saved version for a job →</a></p>}
      <p>Version {active.version.number}{dirty ? ' · Unsaved changes' : ''}</p>
      <p><a href={`${root}/${active.id}/original`}>Download original</a> · <a href={`${root}/${active.id}/versions/${active.version.number}/export/pdf`}>Export saved PDF</a> · <a href={`${root}/${active.id}/versions/${active.version.number}/export/docx`}>Export saved DOCX</a></p>
      <div className="studio-layout">
        <section className="editor"><h3>Review extracted sections</h3>
          {sections.map((section, index) => <fieldset key={index} disabled={working}>
            <legend>Section {index + 1}</legend>
            <label>Heading<input value={section.heading} maxLength={120} onChange={event => change(index, 'heading', event.target.value)} /></label>
            <label>Content<textarea value={section.text} rows={5} maxLength={30000} onChange={event => change(index, 'text', event.target.value)} /></label>
            <div className="editor-actions">
              <button type="button" disabled={!index} onClick={() => move(index, -1)}>Move up</button>
              <button type="button" disabled={index === sections.length - 1} onClick={() => move(index, 1)}>Move down</button>
              <button type="button" onClick={() => update(sections.filter((_, position) => position !== index))}>Remove</button>
            </div>
          </fieldset>)}
          <div className="editor-actions">
            <button disabled={working || sections.length >= 100} onClick={() => update([...sections, { heading: 'New section', text: '' }])}>Add section</button>
            <button disabled={working || !dirty || !sections.length || sections.some(section => !section.heading.trim())} onClick={() => write('versions', { sections })}>Save new version</button>
            {dirty && <button disabled={working} onClick={() => { setSections(active.version.sections); setDirty(false) }}>Discard edits</button>}
          </div>
        </section>
        <section className="resume-preview"><h3>Live preview</h3>{sections.map((section, index) => <section key={index}><h4>{section.heading}</h4><p>{section.text}</p></section>)}</section>
      </div>
      <JobTarget key={active.id + ':' + active.version.number} resume={active} sections={sections}
        disabled={dirty || working} onApply={(index, value) => change(index, 'text', value)} request={request} />
      <h3>Version history</h3>
      <ul>{history.map(({ number, created_at }) => <li key={number}>Version {number} · <time dateTime={created_at}>{new Date(created_at).toLocaleDateString()}</time>
        {number !== active.version.number && <button className="text-button" disabled={working || dirty} onClick={() => write('restore', { target_version: number })}>Restore as new version</button>}
      </li>)}</ul>
    </>}
  </>
}
