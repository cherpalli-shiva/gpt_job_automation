'use client'

import { useEffect, useState } from 'react'

export default function JobStatus({ project, api, onTrack, reopen }) {
  const [jobs, setJobs] = useState([])
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [poll, setPoll] = useState(0)
  const path = '/' + project.id + '/jobs'
  useEffect(() => {
    let active = true
    let timer
    async function refresh() {
      try {
        const records = await api(path)
        if (!active) return
        setJobs(records)
        if (records.some(j => j.status === 'pending' || j.status === 'running')) {
          timer = setTimeout(refresh, 1500)
        }
      } catch (err) { if (active) setError(err.message) }
    }
    refresh()
    return () => { active = false; clearTimeout(timer) }
  }, [path, api, poll])

  async function submit(url, body) {
    setPending(true)
    setError('')
    try {
      const result = await api(url, 'POST', body)
      setPoll(n => n + 1)
      if (url === path) onTrack(result.id)
    }
    catch (err) { setError(err.message) }
    finally { setPending(false) }
  }

  return <details><summary>Background processing</summary>
    <form onSubmit={event => {
      event.preventDefault()
      submit(path, { revision: project.revision, mode: new FormData(event.currentTarget).get('mode') })
    }}>
      <label>Background editing mode <select name="mode" defaultValue="targeted">
        <option value="targeted">Targeted</option><option value="conservative">Conservative</option><option value="deep">Deep tailoring</option>
      </select></label>{' '}<button disabled={pending}>Queue enhancement</button>
    </form>
    {error && <><p role="alert">{error}</p><button onClick={() => { setError(''); setPoll(n => n + 1) }}>Refresh job history</button></>}
    <ul>{jobs.map(job => <li key={job.id}>{job.mode} · {job.status} {job.error}
      {['pending','running'].includes(job.status) && <>
        <button disabled={pending} onClick={() => onTrack(job.id)}>Track this job</button>
        <button disabled={pending} onClick={() => submit(path + '/' + job.id + '/cancel', {})}>Cancel job</button>
      </>}
      {job.status === 'completed' && <button onClick={reopen}>Load current results</button>}
    </li>)}</ul>
  </details>
}
