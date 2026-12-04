'use client'

import { useEffect, useState } from 'react'

export default function JobTarget({ resume, sections, disabled, onApply, request }) {
  const path = `/${resume.id}`
  const [target, setTarget] = useState(undefined)
  const [result, setResult] = useState(null)
  const [suggestion, setSuggestion] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    let active = true
    request(path + '/job-description').then(value => {
      if (active) setTarget(value)
    }).catch(error => {
      if (active) setError(error.message)
    })
    return () => { active = false }
  }, [path, request])

  async function run(action) {
    setPending(true)
    setMessage('')
    setError('')
    try { await action() } catch (error) { setError(error.message) } finally { setPending(false) }
  }

  async function save(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setResult(null)
    setSuggestion(null)
    const requirements = ['required', 'preferred'].flatMap(priority =>
      data.get(priority).split('\n').map(phrase => phrase.trim()).filter(Boolean).map(phrase => ({ phrase, priority })),
    )
    await run(async () => {
      const saved = await request(path + '/job-description', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: data.get('title'), company: data.get('company'), description: data.get('description'), requirements }),
      })
      setTarget(saved)
      setMessage('Job description saved.')
    })
  }

  return <section className="re-panel re-target re-project-stage" id="resume-target" tabIndex={-1}>
    <h3>Target role</h3>
    <p>Optional. Add the role and confirm the phrases you want to compare with this saved resume.</p>
    <p role="alert">{error}</p>
    <p role="status">{pending ? 'Working…' : message}</p>
    {target === undefined && (error ? <button className="text-button" disabled={pending}
      onClick={() => run(async () => setTarget(await request(path + '/job-description')))}>Retry loading target</button> : <p>Loading target…</p>)}
    {target !== undefined && <form className="account-form re-two-columns" onSubmit={save}>
      <label>Job title<input name="title" defaultValue={target?.title} required maxLength={120} /></label>
      <label>Company<input name="company" defaultValue={target?.company} maxLength={120} /></label>
      <label className="re-full">Job description<textarea name="description" rows={5} defaultValue={target?.description} required maxLength={20000} /></label>
      {['required', 'preferred'].map(priority => <label key={priority}>
        {priority === 'required' ? 'Required' : 'Preferred'} phrases, one per line
        <textarea name={priority} rows={4} defaultValue={target?.requirements.filter(item => item.priority === priority).map(item => item.phrase).join('\n')} maxLength={6100} />
      </label>)}
      <button disabled={pending}>Save target role</button>
    </form>}
    {target && <><section>
      <h4>Resume alignment</h4>
      <p>Exact matches count as one point and transferable matches as half a point. Each percentage uses the number of requirements in its group. This score describes phrase alignment.</p>
      <button disabled={pending || disabled} onClick={() => run(async () => setResult(await request(path + `/analysis?version=${resume.version.number}`)))}>Analyze saved version</button>
      {result && <>
        <dl className="alignment-metrics">
          {[['Required', result.required_alignment], ['Preferred', result.preferred_alignment]].map(([label, score]) =>
            <div key={label} aria-label={`${label} alignment ${score == null ? 'unavailable' : score + '%'}`}>
              <dt>{label} alignment</dt><dd>{score == null ? 'Unavailable' : `${score}%`}</dd>
            </div>)}
        </dl>
        <div className="re-evidence-list">{result.matches.map(match => <article className="evidence-card" key={`${match.priority}:${match.phrase}`}>
          <strong>{match.phrase}</strong><p><span className="re-chip" data-tone={match.status === 'exact' ? 'positive' : match.status === 'unsupported' ? 'attention' : undefined}>{match.priority} · {match.status}</span></p>
          {match.evidence && <p>{match.evidence.section} — {match.evidence.text}</p>}
        </article>)}</div>
      </>}
    </section><section>
      <h4>AI ordering suggestions</h4>
      <p>Where enabled, AI can suggest moving existing lines within a skills or projects section. It receives those lines and the confirmed job requirements.</p>
      <form onSubmit={event => {
        event.preventDefault()
        const section = Number(new FormData(event.currentTarget).get('section'))
        setSuggestion(null)
        run(async () => {
          const response = await request(path + '/enhance', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ version: resume.version.number, section }),
          })
          setSuggestion({ ...response, section })
        })
      }}>
        <label>Section <select name="section" required defaultValue="">
          <option value="" disabled>Select a section</option>
          {sections.map((section, index) => ['skills', 'technical skills', 'projects'].includes(section.heading.toLowerCase()) &&
            <option key={index} value={index}>{section.heading}</option>)}
        </select></label>{' '}
        <button disabled={pending || disabled}>Suggest order</button>
      </form>
      {suggestion && <section className="studio-layout comparison-pair" aria-label="Compare suggestion">
        <div className="resume-preview"><h5>Original</h5><p>{suggestion.original_text}</p></div>
        <div className="resume-preview"><h5>Suggested order</h5><p>{suggestion.proposed_text}</p><p>{suggestion.reason}</p>
          <button disabled={disabled} onClick={() => { onApply(suggestion.section, suggestion.proposed_text); setSuggestion(null) }}>Apply to draft</button>{' '}
          <button className="re-quiet" onClick={() => setSuggestion(null)}>Reject</button>
        </div>
      </section>}
    </section></>}
  </section>
}
