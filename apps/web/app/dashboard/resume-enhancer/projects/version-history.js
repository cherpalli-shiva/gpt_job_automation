'use client'

import { useEffect, useState } from 'react'
import Icon from '../../../components/site-icon'
import { projectRequest } from '../project-request'

const pageSize = 50

export default function VersionHistory({ projectId, version }) {
  const [offset, setOffset] = useState(0)
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const path = '/' + projectId + '/versions'
  const key = [version, offset, attempt].join(':')
  const current = result?.key === key ? result : null

  useEffect(() => {
    let active = true
    projectRequest(path + '?offset=' + offset)
      .then(items => { if (active) setResult({ key, items }) })
      .catch(error => { if (active) setResult({ key, error: error.message }) })
    return () => { active = false }
  }, [key, offset, path])

  return <section className="re-panel re-project-stage re-export" id="project-downloads" tabIndex={-1}>
    <span className="re-icon"><Icon name="download" /></span><h3>Saved project versions</h3>
    <p>Download an approved version. Each save preserves its resume and report.</p>
    {!current && <p role="status">Loading saved versions…</p>}
    {current?.error && <><p role="alert">{current.error}</p><button onClick={() => setAttempt(n => n + 1)}>Retry history</button></>}
    {current?.items?.length === 0 && <p>No saved versions on this page.</p>}
    <ol className="re-list" reversed start={Math.max(1, version - offset)}>
      {current?.items?.map(({ number, created_at }) => <li key={number}>
        <div><strong>Version {number}</strong><br/><time dateTime={created_at}>{new Date(created_at).toLocaleDateString()}</time></div>
        <div className="re-actions">
          {['pdf', 'docx'].map(kind => <a key={kind} href={`/api/projects${path}/${number}/${kind}`}>Download {kind.toUpperCase()}</a>)}
          <a download={`applyrix-report-v${number}.json`} href={`/api/projects${path}/${number}/report`}>Download analysis report</a>
        </div>
      </li>)}
    </ol>
    <div className="re-actions">
      {offset > 0 && <button onClick={() => setOffset(offset - pageSize)}>Newer versions</button>}
      {offset + pageSize < version && <button onClick={() => setOffset(offset + pageSize)}>Older versions</button>}
    </div>
  </section>
}
