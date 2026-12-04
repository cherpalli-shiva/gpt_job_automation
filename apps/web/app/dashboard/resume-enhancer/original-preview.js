'use client'

import { useEffect, useState } from 'react'

export default function OriginalPreview({ resumeId }) {
  const href = '/api/documents/' + resumeId + '/original'
  const [requested, setRequested] = useState(0)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!requested) return
    const controller = new AbortController()
    let url
    async function load() {
      try {
        const response = await fetch(href, { signal: controller.signal })
        if (!response.ok) throw new Error('Could not load the original document.')
        const blob = await response.blob()
        if (controller.signal.aborted) return
        if (blob.type === 'application/pdf') url = URL.createObjectURL(blob)
        setPreview({ url })
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message)
      }
    }
    load()
    return () => {
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [requested, href])

  return <div className="re-original">
    <div className="re-actions">
      {(!requested || error) && <button type="button" className="re-quiet" onClick={() => {
        setError('')
        setRequested(n => n + 1)
      }}>{error ? 'Retry original preview' : 'Preview original file'}</button>}
      <a href={href}>Download original file</a>
    </div>
    {error && <p role="alert">{error}</p>}
    {requested && !preview && !error ? <p role="status">Loading original file…</p> : null}
    {preview?.url && <iframe title="Original PDF preview" src={preview.url} />}
    {preview && !preview.url && <p>Download the original DOCX to see its formatting. You can review the extracted text below.</p>}
  </div>
}
