'use client'

import { useState } from 'react'

export default function ResumeMatching() {
  const [results, setResults] = useState([])
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const phrases = form.get('phrases').split('\n').map(line => line.trim()).filter(Boolean)
    setResults([])
    if (phrases.length < 1 || phrases.length > 25 || phrases.some(phrase => phrase.length > 120)) {
      setMessage('Enter 1 to 25 phrases, each with no more than 120 characters.')
      return
    }
    setPending(true)
    setMessage('Comparing…')
    try {
      const response = await fetch('/api/resume-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume: form.get('resume'), phrases }),
      })
      if (!response.ok) {
        setMessage(response.status === 422 ? 'Enter resume text and at least one phrase.' : 'Comparison is unavailable. Please try again.')
        return
      }
      setResults(await response.json())
      setMessage('Comparison complete.')
    } catch {
      setMessage('Could not reach the service. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <header><a className="brand" href="/">◈ ApplyRix</a><nav><a href="/dashboard">Workspace</a></nav></header>
      <main>
        <h1>Resume Enhancer</h1>
        <p>Check whether your resume contains key phrases from a job description. Use sample text in this local tool.</p>
        <form className="match-form" onSubmit={submit}>
          <label>Resume text<textarea name="resume" rows="8" required maxLength="30000" /></label>
          <label>Job description phrases, one per line<textarea name="phrases" rows="8" required maxLength="3025" /></label>
          <button disabled={pending}>Compare phrases</button>
        </form>
        <p role="status">{message}</p>
        {results.length > 0 && <section aria-label="Phrase matches" className="cards">
          {results.map(({ phrase, evidence }) => <article key={phrase}><h2>{phrase}</h2><p>{evidence ?? 'No matching phrase found.'}</p></article>)}
        </section>}
      </main>
    </>
  )
}
