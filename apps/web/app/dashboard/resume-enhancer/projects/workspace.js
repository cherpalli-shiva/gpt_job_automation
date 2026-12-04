'use client'

import { useCallback, useEffect, useState } from 'react'
import Icon from '../../../components/site-icon'
import Workflow from '../../../components/workflow'
import JobStatus from './job-status'

import { projectRequest as api } from '../project-request'
import Processing from './processing'
import AnalysisReport, { ResumeSections, useAnalysisReport } from './analysis-report'

function groupSuggestions(suggestions, employers) {
  const groups = new Map()
  for (const suggestion of suggestions) {
    const employer = employers.find(row => row.evidence_ids.includes(suggestion.target_id))?.employer
    const title = employer ? employer + ' · ' + suggestion.section : suggestion.section
    if (!groups.has(title)) groups.set(title, [])
    groups.get(title).push(suggestion)
  }
  return [...groups.entries()]
}

export default function Workspace({ resume, version, projectId, jobId }) {
  const [project, setProject] = useState(null)
  const [rows, setRows] = useState(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [archived, setArchived] = useState(false)
  const [error, setError] = useState('')
  const [tracked, setTracked] = useState(jobId ? { projectId, jobId } : null)
  const analysis = useAnalysisReport(project)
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

  const refreshJob = useCallback(async id => {
    const latest = await api('/' + id)
    setProject(current => current?.id === id && latest.revision >= current.revision ? latest : current)
  }, [])

  async function open(id) {
    setProject(await api('/' + id))
    const params = new URLSearchParams({ project: id })
    if (tracked?.projectId === id) params.set('job', tracked.jobId)
    window.history.replaceState(null, '', '?' + params + window.location.hash)
  }

  async function change(path, data) {
    await api('/' + project.id + '/' + path, 'POST', { revision: project.revision, ...data })
    await open(project.id)
  }

  function trackJob(id) {
    setTracked({ projectId: project.id, jobId: id })
    window.history.replaceState(null, '', '?' + new URLSearchParams({ project: project.id, job: id }))
  }

  const workflow = project?.workflow
  const employers = analysis.report?.project_id === project?.id ? analysis.report?.employers ?? [] : []
  const groups = groupSuggestions(
    (workflow?.suggestions ?? []).filter(s => filter === 'all' || [s.section, s.risk, s.decision].includes(filter)),
    employers,
  )
  return <><p role="alert">{error}</p>
    <p role="status">{busy ? 'Working…' : ''}</p>
    <fieldset className="project-controls" disabled={busy} aria-busy={busy}>
    {resume && Number.isInteger(version) && !project && <section className="re-panel" aria-labelledby="create-project">
      <h2 id="create-project">Confirm your source resume</h2>
      <p>Start from saved version {version}. Later changes in Studio won’t replace this project’s evidence.</p>
      <form className="account-form" onSubmit={event => {
      event.preventDefault()
      const name = new FormData(event.currentTarget).get('name')
      run(async () => open((await api('', 'POST', { name, resume_id: resume, version, confirm_evidence: true })).id))
    }}>
      <label>Project name<input name="name" required maxLength={120} /></label>
      <label><input type="checkbox" required /> I reviewed version {version} in Studio and confirm its contents as my evidence.</label>
      <button>Create project</button>
      </form>
    </section>}
    <section className="re-panel">
      <details open={!project}><summary>Find a project</summary>
        <div className="re-actions re-search">
          <label>Search projects <input value={search} onChange={e => setSearch(e.target.value)} /></label>
          <label><input type="checkbox" checked={archived} onChange={e => setArchived(e.target.checked)} /> Archived projects</label>
        </div>
        {rows === null ? <p>{error ? 'Project list unavailable.' : 'Loading projects…'}</p> :
          rows.length ? <ul className="re-list">{rows.map(row => <li key={row.id}>
            <button className="text-button" onClick={() => run(() => open(row.id))}>{row.name}</button>
            <span className="re-chip">{row.step}</span>
          </li>)}</ul> : <p>No matching projects. <a href="/dashboard/resume-enhancer/studio">Select a saved resume in Studio</a> to start one.</p>}
      </details>
    </section>
    {project && <section key={project.id}>
      <header className="re-project-title"><p className="eyebrow">Tailoring project</p><h2>{project.name}</h2>
        <Workflow current={workflow.step} />
      </header>
      {tracked?.projectId === project.id && <Processing key={tracked.jobId} projectId={project.id} jobId={tracked.jobId} onComplete={refreshJob} />}
      {workflow.target && <AnalysisReport project={project} result={analysis} />}
      <nav className="re-actions re-stage-links" aria-label="Project sections">
        <a href="#project-target">Target role</a>
        {workflow.target && <a href="#project-alignment">Alignment</a>}
        {['Compare', 'Export'].includes(workflow.step) && <><a href="#project-compare">Review changes</a><a href="#project-final">Final review</a></>}
        {workflow.version > 0 && <a href="#project-downloads">Downloads</a>}
      </nav>
      <div className="re-panel">
      <details><summary>Manage project</summary>
        <form onSubmit={event => {
          event.preventDefault()
          const name = new FormData(event.currentTarget).get('name')
          run(() => change('metadata', { name, archived: project.archived }))
        }}><label>New name <input name="name" defaultValue={project.name} maxLength={120} required /></label> <button>Rename</button></form>
        <div className="editor-actions">
          <button className="re-quiet" onClick={() => run(async () => open((await api('/' + project.id + '/duplicate', 'POST', { revision: project.revision })).id))}>Duplicate</button>
          <button className="re-quiet" onClick={() => run(() => change('metadata', { name: project.name, archived: !project.archived }))}>{project.archived ? 'Unarchive' : 'Archive'}</button>
          <button className="button-danger" onClick={() => {
            if (window.confirm('Delete this project and its saved project versions?')) run(async () => {
              await api('/' + project.id + '?revision=' + project.revision, 'DELETE')
              setProject(null)
              window.history.replaceState(null, '', window.location.pathname)
            })
          }}>Delete project</button>
        </div>
      </details>
      <details><summary>Confirmed evidence and parsing observations</summary>
        <ul>{project.parsing_review.fields.map((field, i) => <li key={i}>{field.field} · {field.value} ({field.confidence})</li>)}</ul>
        {project.parsing_review.periods.map(period => <p key={period.evidence_id + period.source}>{period.section} · {period.source} ({period.start} to {period.end})</p>)}
        {project.parsing_review.warnings.map((item, i) => <p key={i}>{item.message}</p>)}
        {project.profile.evidence.map(item => <p key={item.id}>{item.section} · {item.text}</p>)}
      </details>
      </div>
      <section className="re-panel re-project-stage" id="project-target" tabIndex={-1}>
      <h3>Target role</h3>
      <p>Save a job description to see which requirements are supported by this project’s evidence.</p>
      <form className="account-form re-two-columns" onSubmit={event => {
        event.preventDefault()
        const data = Object.fromEntries(new FormData(event.currentTarget))
        if (workflow.target && !window.confirm('Replace the target and recompute analysis? Previous saved exports will remain available.')) return
        run(() => change('target', data))
      }}>
        <label>Job title<input name="title" defaultValue={workflow.target?.title} required maxLength={120} /></label>
        <label>Company<input name="company" defaultValue={workflow.target?.company} maxLength={120} /></label>
        <label className="re-full">Job description<textarea name="description" rows={6} defaultValue={workflow.target?.description} required maxLength={16000} /></label>
        <button>Save and analyze</button>
      </form>
      </section>
      {workflow.target && <>
        <section className="re-panel re-project-stage" id="project-alignment" tabIndex={-1}>
        <h3>Alignment and clarifications</h3>
        <p>Guidance based on the confirmed source. Review the reasons before deciding what to add.</p>
        <dl className="alignment-metrics">{Object.entries(project.alignment).map(([group, score]) =>
          <div key={group}><dt>{group} alignment</dt><dd>{score}%</dd></div>)}</dl>
        <details><summary>How alignment is estimated</summary><p>Each requirement has equal weight within its group. Direct evidence earns one point, partial evidence half a point, and transferable evidence a quarter point. Missing or unconfirmed evidence earns zero.</p></details>
        <p>{workflow.matches.filter(m => m.classification === 'direct').length} of {workflow.matches.length} requirements have direct evidence.</p>
        <div className="re-evidence-list">{workflow.matches.map(m => <article className="evidence-card" key={m.id}><strong>{m.phrase}</strong>
          <p><span className="re-chip" data-tone={m.classification === 'direct' ? 'positive' : undefined}>{m.priority} · {m.classification}</span></p>
          <p>{m.reason} {m.recommended_action}</p>
          {m.evidence_ids.map(id => <blockquote key={id}>{project.profile.evidence.find(item => item.id === id)?.text}</blockquote>)}
          {(m.classification !== 'direct' || workflow.answers[m.id]) && <details><summary>Clarify your experience with {m.phrase}</summary>
            <form className="account-form" onSubmit={e => {
              e.preventDefault(); const data = Object.fromEntries(new FormData(e.currentTarget))
              run(() => change('answers/' + m.id, { ...data, confirm_for_project: data.confirm_for_project === 'on' }))
            }}>
              <label>Response<select name="answer" defaultValue={workflow.answers[m.id]?.answer || 'skip'}>
                {['skip','yes','no','explain'].map(v => <option key={v}>{v}</option>)}</select></label>
              <label>Your supporting context<textarea name="context" maxLength={1500} defaultValue={workflow.answers[m.id]?.context} /></label>
              <label><input type="checkbox" name="confirm_for_project" defaultChecked={workflow.answers[m.id]?.confirm_for_project} /> Use my statement as confirmed evidence in this project</label>
              <button>Save clarification</button>
            </form></details>}
        </article>)}</div>
        </section>
        <section className="re-panel re-project-stage">
        <h3 id="project-generation">Tailor this resume</h3>
        <p>Generate supported changes, then review what to keep. Changes are never applied to your original.</p>
        <form onSubmit={e => {
          e.preventDefault(); const mode = new FormData(e.currentTarget).get('mode')
          run(() => change('generate', { mode }))
        }} className="re-actions"><label>Editing mode <select name="mode" defaultValue={workflow.mode}><option value="targeted">Targeted</option><option value="conservative">Conservative</option><option value="deep">Deep tailoring</option></select></label>
          <button>Generate supported changes</button></form>
        <JobStatus key={tracked?.jobId} project={project} api={api} onTrack={trackJob} reopen={() => run(() => open(project.id))} />
        </section>
      </>}
      {['Compare', 'Export'].includes(workflow.step) && <section className="re-panel re-project-stage" id="project-compare" tabIndex={-1}>
        <h3>Compare changes</h3>
        <p>Look at the original and proposed wording side by side. Only accepted changes appear in the tailored preview.</p>
        {!workflow.suggestions.length && <p>No supported wording changes found for this version.</p>}
        {workflow.suggestions.length > 0 && <div className="editor-actions"><label>Filter changes <select value={filter} onChange={e => setFilter(e.target.value)}>
          {Array.from(new Set(['all','accepted','rejected','pending','review', ...workflow.suggestions.map(s => s.section)])).map(key => <option key={key}>{key}</option>)}</select></label>
          <button onClick={() => run(() => change('bulk-accept', {}))}>Accept pending low-risk changes</button></div>}
        {workflow.suggestions.length > 0 && !groups.length && <p>No changes match this filter.</p>}
        {groups.map(([title, suggestions]) => <section className="re-change-group" key={title}>
          <h4>{title}</h4>
          {suggestions.map(s => <article className="suggestion-card" key={s.id}>
          <h5>{s.section} <span className="re-chip" data-tone={s.decision === 'accepted' ? 'positive' : undefined}>· {s.decision}</span></h5>
          <p className="re-help">Evidence validation · {s.validation}</p><div className="studio-layout comparison-pair">
            <section className="resume-preview"><strong>Original</strong><p>{s.original || 'New summary line'}</p></section>
            <section className="resume-preview"><strong>Proposed</strong><p>{s.proposed}</p></section></div>
          <details><summary>Reason and supporting evidence</summary><p>{s.reason}</p>
            {s.evidence_ids.map(id => <blockquote key={id}>{project.profile.evidence.find(e => e.id === id)?.text}<br/><small>{id}</small></blockquote>)}</details>
          {s.change_type === 'clarity' && <p><button onClick={() => run(async () => {
            const job = await api('/' + project.id + '/jobs/regenerate/' + s.id, 'POST', { revision: project.revision })
            trackJob(job.id)
          })}>Regenerate with configured OpenAI model</button></p>}
          {s.change_type === 'clarity' && <details><summary>Edit wording</summary><form className="account-form" onSubmit={e => {
            e.preventDefault(); const proposed = new FormData(e.currentTarget).get('proposed')
            run(() => change('suggestions/' + s.id + '/edit', { proposed }))
          }}><label>Revised wording<textarea name="proposed" defaultValue={s.proposed} required /></label><button>Validate edit</button></form></details>}
          <div className="editor-actions">{['accepted','rejected'].map(decision => <button key={decision} className={decision === 'rejected' ? 're-quiet' : undefined} disabled={s.decision === decision}
            onClick={() => run(() => change('suggestions/' + s.id, { decision }))}>{decision === 'accepted' ? 'Accept' : 'Reject'}</button>)}</div>
          </article>)}
        </section>)}
      </section>}
      {['Compare', 'Export'].includes(workflow.step) && <section className="re-panel re-project-stage" id="project-final" tabIndex={-1}>
        <h3>Final review</h3>
        {analysis.report?.project_id === project.id && analysis.report.revision === project.revision && <p><strong>Approved score</strong> · {analysis.report.final.total}/100</p>}
        <details><summary>Preview tailored resume</summary><div className="resume-preview"><ResumeSections sections={project.preview} /></div></details>
        {workflow.step === 'Compare' && <p><button onClick={() => run(() => change('versions', {}))}>Save tailored version</button></p>}
      </section>}
      {workflow.version > 0 && <section className="re-panel re-project-stage re-export" id="project-downloads" tabIndex={-1}>
        <span className="re-icon"><Icon name="download" /></span><h3>Saved project versions</h3>
        <p>Download a saved version. New edits won’t replace an earlier export.</p>
        <ol className="re-list" reversed>{Array.from({length: workflow.version}, (_, index) => {
          const number = workflow.version - index
          return <li key={number}><strong>Version {number}</strong><div className="re-actions">{['pdf','docx'].map(kind =>
            <a key={kind} href={`/api/projects/${project.id}/versions/${number}/${kind}`}>Download {kind.toUpperCase()}</a>)}<a download={`applyrix-report-v${number}.json`} href={`/api/projects/${project.id}/versions/${number}/report`}>Download analysis report</a></div></li>
        })}</ol>
      </section>}
      {workflow.suggestions.some(s => s.decision === 'accepted') && <div className="re-panel"><details><summary>Interview preparation</summary>
        {workflow.suggestions.filter(s => s.decision === 'accepted').map(s => <p key={s.id}>What did you personally contribute, and how would you explain the evidence behind “{s.proposed}”?</p>)}</details></div>}
    </section>}
    </fieldset></>
}
