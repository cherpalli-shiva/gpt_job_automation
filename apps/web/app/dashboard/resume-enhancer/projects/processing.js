'use client'

import { useEffect, useState } from 'react'
import { projectRequest } from '../project-request'

export default function Processing({ projectId, jobId, onComplete }) {
  const [state, setState] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    let timer
    async function refresh() {
      try {
        const job = await projectRequest('/' + projectId + '/jobs/' + jobId)
        if (!active) return
        setState(job)
        if (job.status === 'completed') await onComplete(projectId)
        else if (['pending', 'running'].includes(job.status)) timer = setTimeout(refresh, 1300)
      } catch (e) { if (active) setError(e.message) }
    }
    setError('')
    refresh()
    return () => { active = false; clearTimeout(timer) }
  }, [projectId, jobId, attempt, onComplete])
  return <section className="re-panel" aria-label="Enhancement processing"><h3>Enhancement processing</h3>
    <p role="status">{state ? 'Status · ' + state.status : 'Checking job status…'} {state?.error}</p>
    {error && <><p role="alert">{error}</p><button onClick={() => setAttempt(n => n + 1)}>Retry status check</button></>}
    {['failed','cancelled'].includes(state?.status) && <a href="#project-alignment">Review the target and start another run</a>}
  </section>
}
