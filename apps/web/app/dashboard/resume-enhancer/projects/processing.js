'use client'

import { useEffect, useState } from 'react'
import { projectRequest } from '../project-request'

export default function Processing({ projectId, jobId, onComplete }) {
  const [state, setState] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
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
  const status = state?.status
  const stages = [['pending', 'Queued'], ['running', 'Enhancing'], ['completed', 'Ready to review']]
  return <section className="re-panel" aria-label="Enhancement processing"><h3>Enhancement processing</h3>
    <ol className="re-processing-steps">{stages.map(([value, label]) =>
      <li key={value} aria-current={value === status ? 'step' : undefined}>{label}</li>
    )}</ol>
    <p role="status">{status === 'completed' ? 'Enhancement completed.' : status ? 'Status · ' + status : 'Checking job status…'}</p>
    {state?.error && <p role="alert">{state.error}</p>}
    {error && <><p role="alert">{error}</p><button onClick={() => setAttempt(n => n + 1)}>Retry status check</button></>}
    {['failed','cancelled'].includes(status) && <a href="#project-generation">Return to enhancement options</a>}
  </section>
}
