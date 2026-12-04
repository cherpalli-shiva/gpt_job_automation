'use client'

import { useEffect, useState } from 'react'
import { projectRequest } from '../project-request'

const versions = ['original','proposed','final']
const label = text => text.replaceAll('_',' ')
function ResumeSections({ sections }) {
  return sections.map(({ heading, text }, i) => <section key={i}><h4>{heading}</h4><p style={{whiteSpace:'pre-wrap'}}>{text}</p></section>)
}

export default function AnalysisReport({ project }) {
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    setError('')
    projectRequest('/' + project.id + '/report').then(value => { if (active) setReport(value) })
      .catch(e => { if (active) setError(e.message) })
    return () => { active = false }
  }, [project.id, project.revision, attempt])
  if (error) return <section className="re-panel"><h3>Document alignment</h3><p role="alert">Report unavailable. {error}</p><button onClick={() => setAttempt(n => n + 1)}>Retry report</button></section>
  if (report?.project_id === project.id && report.revision > project.revision) return <p role="status">This project changed in another session. <a href={'?project=' + project.id}>Reload project</a> to see its latest report.</p>
  if (!report || report.project_id !== project.id || report.revision !== project.revision) return <p role="status">Loading current alignment report…</p>
  const delta = report.proposed.total - report.original.total
  const changedExperience = report.changes.filter(change =>
    change.change_type === 'clarity' && ['experience', 'professional experience', 'work experience'].includes(change.section.toLowerCase())
  )
  return <section className="re-panel re-report"><h3>Document alignment</h3>
    <dl className="alignment-metrics">{versions.map(key => <div key={key}><dt>{key === 'final' ? 'Final approved' : key} score</dt><dd>{report[key].total}/100</dd></div>)}</dl>
    <p>Proposed change · {delta > 0 ? '+' : ''}{delta} points. The final score reflects accepted changes.</p>
    <table><caption>Category breakdown</caption><thead><tr><th>Category</th>{versions.map(key => <th key={key}>{key}</th>)}</tr></thead>
      <tbody>{Object.entries(report.original.categories).map(([name, category]) => <tr key={name}><th>{label(name)} (/{category.maximum})</th>{versions.map(key => <td key={key}>{report[key].categories[name].points}</td>)}</tr>)}</tbody></table>
    <dl>{[['Matched skills',report.matched_skills],['Supported skills added',report.supported_skills_added],['Missing skills',report.missing_skills]].map(([name,skills]) => <div key={name}><dt><strong>{name}</strong></dt><dd>{skills.join(', ') || 'None identified'}</dd></div>)}</dl>
    <details><summary>Keyword and responsibility coverage</summary>{[['Keywords','keywords','keyword_hits'],['Responsibilities','responsibilities','responsibility_hits']].map(([name,all,hits]) =>
      <section key={name}><h4>{name}</h4><p>Target · {report[all].join(', ') || 'None extracted'}</p>{versions.map(key => <p key={key}>{key} · {report[key][hits].length}/{report[all].length} · {report[key][hits].join(', ') || 'None identified'}</p>)}</section>)}</details>
    <details><summary>Employer experience</summary>{!report.employers.length && <p>No employer records identified.</p>}
      {report.employers.map((row,i) => <section key={i}><h4>{row.employer || 'Employer unspecified'}</h4><p>Direct requirements · {row.direct_requirement_ids.map(id => report.requirements.find(r => r.id === id)?.phrase || id).join(', ') || 'None'}</p>
        {row.evidence_ids.map(id => <p key={id}>{report.evidence.find(e => e.id === id)?.text || id}</p>)}</section>)}</details>
    <p>{report.changes.length} suggested changes · {changedExperience.length} changed experience bullets · {report.changes.filter(s => s.decision === 'accepted').length} accepted</p>
    <details><summary>Compare complete resumes</summary><div className="studio-layout">{['original','proposed'].map(key => <article className="resume-preview" key={key}><h3>{key} resume</h3><ResumeSections sections={report.sections[key]} /></article>)}</div></details>
    <details><summary>Final approved resume</summary><div className="resume-preview"><ResumeSections sections={report.sections.final}/></div></details>
    <p className="re-help">ApplyRix document alignment estimate · {report.methodology}</p>
  </section>
}
