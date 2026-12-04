'use client'

import { useEffect, useState } from 'react'

async function api(path, method = 'GET', data) {
  const response = await fetch('/api/projects' + path, {
    method, cache: 'no-store', headers: { 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined,
  })
  if (response.status === 204) return
  const value = await response.json()
  if (!response.ok) throw new Error(value.detail || 'Project request failed.')
  return value
}

export default function Workspace({ resume, version, projectId }) {
  const [project, setProject] = useState(null)
  const [rows, setRows] = useState([])
  const [search, setSearch] = useState('')
  const [archived, setArchived] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    api('?' + new URLSearchParams({ search, archived })).then(items => {
      if (active) setRows(items)
    }).catch(e => { if (active) setError(e.message) })
    return () => { active = false }
  }, [search, archived, project])

  useEffect(() => {
    if (projectId) api('/' + projectId).then(setProject).catch(e => setError(e.message))
  }, [projectId])

  async function run(operation) {
    setBusy(true)
    setError('')
    try { await operation() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  async function open(id) {
    setProject(await api('/' + id))
    window.history.replaceState(null, '', '?project=' + encodeURIComponent(id))
  }

  async function change(path, data) {
    await api('/' + project.id + '/' + path, 'POST', { revision: project.revision, ...data })
    await open(project.id)
  }

  const workflow = project?.workflow
  return <><p role="alert">{error}</p>
    <fieldset className="project-controls" disabled={busy}>
    {resume && Number.isInteger(version) && !project && <form className="account-form" onSubmit={event => {
      event.preventDefault()
      const name = new FormData(event.currentTarget).get('name')
      run(async () => open((await api('', 'POST', { name, resume_id: resume, version, confirm_evidence: true })).id))
    }}>
      <label>Project name<input name="name" required maxLength={120} /></label>
      <label><input type="checkbox" required /> I reviewed version {version} in Studio and confirm its contents as my evidence.</label>
      <button>Create project</button>
    </form>}
    <details open={!project}><summary>Find a project</summary>
      <label>Search projects <input value={search} onChange={e => setSearch(e.target.value)} /></label>{' '}
      <label><input type="checkbox" checked={archived} onChange={e => setArchived(e.target.checked)} /> Archived projects</label>
      <ul>{rows.map(row => <li key={row.id}><button className="text-button" onClick={() => run(() => open(row.id))}>{row.name}</button> · {row.step}</li>)}</ul>
      {!rows.length && <p>No matching projects. Select a saved resume in Studio to start one.</p>}
    </details>
    {project && <section key={project.id}>
      <h2>{project.name}</h2><p>Current step · {workflow.step}</p>
      <details><summary>Manage project</summary>
        <form onSubmit={event => {
          event.preventDefault()
          const name = new FormData(event.currentTarget).get('name')
          run(() => change('metadata', { name, archived: project.archived }))
        }}><label>New name <input name="name" defaultValue={project.name} maxLength={120} required /></label> <button>Rename</button></form>
        <div className="editor-actions">
          <button onClick={() => run(async () => open((await api('/' + project.id + '/duplicate', 'POST', { revision: project.revision })).id))}>Duplicate</button>
          <button onClick={() => run(() => change('metadata', { name: project.name, archived: !project.archived }))}>{project.archived ? 'Unarchive' : 'Archive'}</button>
          <button onClick={() => {
            if (window.confirm('Delete this project and its saved project versions?')) run(async () => {
              await api('/' + project.id + '?revision=' + project.revision, 'DELETE')
              setProject(null)
              window.history.replaceState(null, '', window.location.pathname)
            })
          }}>Delete project</button>
        </div>
      </details>
      <h3>Target role</h3>
      <form className="account-form" onSubmit={event => {
        event.preventDefault()
        const data = Object.fromEntries(new FormData(event.currentTarget))
        if (workflow.target && !window.confirm('Replace the target and recompute analysis? Previous saved exports will remain available.')) return
        run(() => change('target', data))
      }}>
        <label>Job title<input name="title" defaultValue={workflow.target?.title} required maxLength={120} /></label>
        <label>Company<input name="company" defaultValue={workflow.target?.company} maxLength={120} /></label>
        <label>Job description<textarea name="description" rows={6} defaultValue={workflow.target?.description} required maxLength={16000} /></label>
        <button>Save and analyze</button>
      </form>
      {workflow.target && <>
        <h3>Alignment and clarifications</h3>
        <p>{workflow.matches.filter(m => m.classification === 'direct').length} of {workflow.matches.length} requirements have direct evidence.</p>
        {workflow.matches.map(m => <article key={m.id}><strong>{m.phrase}</strong> · {m.priority} · {m.classification}
          {m.evidence_ids.map(id => <blockquote key={id}>{project.profile.evidence.find(item => item.id === id)?.text}</blockquote>)}
          {m.classification !== 'direct' && <details><summary>Clarify your experience with {m.phrase}</summary>
            <form className="account-form" onSubmit={e => {
              e.preventDefault(); const data = Object.fromEntries(new FormData(e.currentTarget))
              run(() => change('answers/' + m.id, data))
            }}>
              <label>Response<select name="answer" defaultValue={workflow.answers[m.id]?.answer || 'skip'}>
                {['skip','yes','no','explain'].map(v => <option key={v}>{v}</option>)}</select></label>
              <label>Your supporting context<textarea name="context" maxLength={1500} defaultValue={workflow.answers[m.id]?.context} /></label>
              <button>Save clarification</button>
            </form></details>}
        </article>)}
        <h3>Tailor this resume</h3>
        <form onSubmit={e => {
          e.preventDefault(); const mode = new FormData(e.currentTarget).get('mode')
          run(() => change('generate', { mode }))
        }}><label>Editing mode <select name="mode" defaultValue={workflow.mode}><option value="targeted">Targeted</option><option value="conservative">Conservative</option></select></label>{' '}
          <button>Generate supported changes</button></form>
      </>}
      {['Compare', 'Export'].includes(workflow.step) && <>
        <h3>Compare changes</h3>
        {!workflow.suggestions.length && <p>No supported wording changes found for this version.</p>}
        {workflow.suggestions.map(s => <article key={s.id}>
          <h4>{s.section} · {s.decision}</h4><div className="studio-layout">
            <section className="resume-preview"><strong>Original</strong><p>{s.original || 'New summary line'}</p></section>
            <section className="resume-preview"><strong>Proposed</strong><p>{s.proposed}</p></section></div>
          <details><summary>Reason and supporting evidence</summary><p>{s.reason}</p>
            {s.evidence_ids.map(id => <blockquote key={id}>{project.profile.evidence.find(e => e.id === id)?.text}<br/><small>{id}</small></blockquote>)}</details>
          <div className="editor-actions">{['accepted','rejected'].map(decision => <button key={decision} disabled={s.decision === decision}
            onClick={() => run(() => change('suggestions/' + s.id, { decision }))}>{decision === 'accepted' ? 'Accept' : 'Reject'}</button>)}</div>
        </article>)}
        {workflow.step === 'Compare' && <p><button onClick={() => run(() => change('versions', {}))}>Save tailored version</button></p>}
      </>}
      {workflow.version > 0 && <><h3>Saved project versions</h3>{Array.from({length: workflow.version}, (_, index) =>
        <p key={index}>Version {index + 1} · {['pdf','docx'].map(kind => <a key={kind} href={`/api/projects/${project.id}/versions/${index+1}/${kind}`}>Download {kind.toUpperCase()} </a>)}</p>)}</>}
    </section>}
    </fieldset></>
}
