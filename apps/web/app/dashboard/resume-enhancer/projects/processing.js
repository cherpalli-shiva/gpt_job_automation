'use client'

import { useEffect, useState } from 'react'
import { projectRequest } from '../project-request'

export default function Processing({ projectId, jobId, onComplete }) {
  const [state, setState] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [retrying, setRetrying] = useState(false)
  const path = '/' + projectId + '/jobs/' + jobId
  useEffect(() => {
    let active = true
    let timer
    async function refresh() {
      try {
        const job = await projectRequest(path)
        if (!active) return
        setState(job)
        if (job.status === 'completed') await onComplete(projectId)
        else if (['pending', 'running'].includes(job.status)) timer = setTimeout(refresh, 1300)
      } catch (e) { if (active) setError(e.message) }
    }
    setError('')
    refresh()
    return () => { active = false; clearTimeout(timer) }
  }, [projectId, path, attempt, onComplete])
  async function retryJob() {
    setRetrying(true)
    setError('')
    try {
      setState(await projectRequest(path + '/retry', 'POST'))
      setAttempt(n => n + 1)
    } catch (err) {
      setError(err.message)
    } finally {
      setRetrying(false)
    }
  }

  const status = state?.status
  const terminalFailure = ['failed', 'cancelled'].includes(status)
  const canRetry = terminalFailure && state.mode !== 'rewrite' && state.retried === false
  const stages = [['pending', 'Queued'], ['running', 'Enhancing'], ['completed', 'Ready to review']]
  return <section className="re-panel" aria-label="Enhancement processing"><h3>Enhancement processing</h3>
    <ol className="re-processing-steps">{stages.map(([value, label]) =>
      <li key={value} aria-current={value === status ? 'step' : undefined}>{label}</li>
    )}</ol>
    <p role="status">{retrying ? 'Requeueing enhancement…' : status === 'completed' ? 'Enhancement completed.' : status ? 'Status · ' + status : 'Checking job status…'}</p>
    {state?.error && <p role="alert">{state.error}</p>}
    {error && <><p role="alert">{error}</p><button onClick={() => setAttempt(n => n + 1)}>Retry status check</button></>}
    {terminalFailure && <div className="re-actions">
      {canRetry && <button type="button" disabled={retrying} onClick={retryJob}>Retry enhancement</button>}
      <a href="#project-generation">Return to enhancement options</a>
    </div>}
  </section>
}
