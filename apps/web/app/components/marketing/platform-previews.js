'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Icon from '../site-icon'
import { candidate, jobs, records, stages, threads } from './platform-preview-data'
import './platform-previews.css'

function Frame({ title, icon, children }) {
  const id = useId()
  return <section className="pp-frame" aria-labelledby={id}>
    <div className="pp-bar">
      <span className="pp-app-icon"><Icon name={icon} /></span>
      <div><p className="pp-kicker">Fictional workspace</p><h3 id={id}>{title}</h3></div>
      <span className="pp-badge">Planned preview</span>
    </div>
    <div className="pp-body">{children}</div>
  </section>
}

function Fact({ term, children }) {
  return <div><dt>{term}</dt><dd>{children}</dd></div>
}

function Choice({ label, value, options, onChange, className = '' }) {
  return <label className={`pp-field ${className}`}>{label}
    <select value={value} onChange={event => onChange(event.target.value)}>
      {options.map(option => <option key={option}>{option}</option>)}
    </select>
  </label>
}

function ChoiceButton({ children, primary = false, ...props }) {
  return <button type="button" className={`pp-btn${primary ? ' pp-primary' : ''}`} {...props}>{children}</button>
}

function MatchAnalysis({ job }) {
  const matched = job.skills.filter(skill => candidate.skills.includes(skill))
  const missing = job.skills.filter(skill => !candidate.skills.includes(skill))
  const experienceGap = job.years - candidate.years
  const gaps = [...missing.map(skill => `${skill} isn’t documented`), ...(experienceGap > 0 ? [`${experienceGap} more year of experience requested`] : [])]
  return <div className="pp-match">
    <p>{job.description}</p>
    <p className="pp-kicker"><Icon name="grid" /> Job Matching · {candidate.name}</p>
    <strong>Alignment: {matched.length} of {job.skills.length} required skills</strong>
    <dl className="pp-facts">
      <Fact term="Skill alignment">{matched.join(', ') || 'None documented'} in the sample resume.</Fact>
      <Fact term="Experience">{candidate.years} years documented; {job.years} requested.</Fact>
      <Fact term="Role preference">{candidate.roles.includes(job.title) ? 'Matches a preferred role.' : 'Outside the preferred analyst roles.'}</Fact>
      <Fact term="Location preference">{job.mode === 'Remote' ? 'Remote work fits the preference.' : job.city === candidate.city ? 'Portland fits the location preference.' : 'Outside the Portland or remote preference.'}</Fact>
      <Fact term="Gaps">{gaps.length ? `${gaps.join('; ')}.` : 'No required skill or experience gaps in this example.'}</Fact>
      <Fact term="Recommended version">{job.version}. {job.reason}</Fact>
    </dl>
  </div>
}

function JobCard({ job, saved, onSave }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return <article className="pp-job">
    <div className="pp-row">
      <span className="pp-monogram" aria-hidden="true">{job.mark}</span>
      <div><p className="pp-meta">{job.company}</p><h4>{job.title}</h4></div>
    </div>
    <p className="pp-location">{job.city} <span aria-hidden="true">/</span> {job.mode} <span aria-hidden="true">/</span> {job.years}+ years</p>
    <ul className="pp-tags" aria-label="Required skills">{job.skills.map(skill => <li key={skill}>{skill}</li>)}</ul>
    <p className="pp-meta">Source: {job.source}</p>
    <div className="pp-actions">
      <ChoiceButton aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {open ? 'Hide job & match' : 'View job & match'}
      </ChoiceButton>
      <ChoiceButton aria-label={`Save ${job.title} at ${job.company}`} aria-pressed={saved} onClick={onSave}>
        {saved && <Icon name="check" />}{saved ? 'Saved' : 'Save'}
      </ChoiceButton>
    </div>
    <div id={id} hidden={!open}>{open && <MatchAnalysis job={job} />}</div>
  </article>
}

const anyCity = 'All locations'
const anyMode = 'All work modes'
const cities = [anyCity, ...new Set(jobs.map(job => job.city))]
const modes = [anyMode, ...new Set(jobs.map(job => job.mode))]

export function DiscoveryPreview() {
  const [query, setQuery] = useState('')
  const [city, setCity] = useState(anyCity)
  const [mode, setMode] = useState(anyMode)
  const [saved, setSaved] = useState([])
  const words = query.toLowerCase().trim().split(/\s+/)
  const matches = jobs.filter(job => {
    const text = [job.title, job.company, job.description, job.city, job.mode, ...job.skills].join(' ').toLowerCase()
    return words.every(word => text.includes(word)) && (city === anyCity || city === job.city) && (mode === anyMode || mode === job.mode)
  })
  function reset() { setQuery(''); setCity(anyCity); setMode(anyMode) }
  return <Frame title="Job discovery" icon="search">
    <div className="pp-filters">
      <label className="pp-field pp-query">Title, company or keyword
        <span><Icon name="search" /><input type="search" value={query} placeholder="Try SQL or Reed & Finch"
          onChange={event => setQuery(event.target.value)} /></span>
      </label>
      <Choice label="Location" value={city} options={cities} onChange={setCity} />
      <Choice label="Work mode" value={mode} options={modes} onChange={setMode} />
    </div>
    <div className="pp-between">
      <p className="pp-count" role="status">{matches.length} {matches.length === 1 ? 'role' : 'roles'} found <span>· {saved.length} saved</span></p>
      {(query || city !== anyCity || mode !== anyMode) && <button className="pp-link" type="button" onClick={reset}>Clear filters</button>}
    </div>
    {matches.length ? <div className="pp-jobs">{matches.map(job => <JobCard key={job.id} job={job} saved={saved.includes(job.id)}
      onSave={() => setSaved(ids => ids.includes(job.id) ? ids.filter(id => id !== job.id) : [...ids, job.id])} />)}</div>
      : <p className="pp-empty">No fictional roles match. Try a broader keyword or clear the filters.</p>}
  </Frame>
}

const workflow = [
  ['Discover', 'Choose a discovered role', 'Use this opportunity'],
  ['Resume', 'Select a saved resume', 'Use this version'],
  ['Enhance', 'Request an enhancement', 'Preview enhancement'],
  ['Answers', 'Prepare truthful answers', 'Review application'],
  ['Review', 'Review the complete application', 'Continue to approval'],
  ['Approve', 'Approve this application', 'Approve sample'],
  ['Submit', 'Preview supported submission', 'Simulate submission'],
  ['Track', 'Save the application status', 'Save sample status'],
]

function ApplicationPacket({ version }) {
  return <dl className="pp-facts">
    <Fact term="Target">{jobs[0].title} · {jobs[0].company}</Fact>
    <Fact term="Source resume">{version} <small>Original unchanged</small></Fact>
    <Fact term="Proposed wording">Built Tableau dashboards for weekly inventory reviews.</Fact>
    <Fact term="Application answer">Three years of inventory reporting. No professional Python experience claimed.</Fact>
  </dl>
}

function WorkflowContent({ step, version, setVersion, complete }) {
  switch (step) {
    case 0: return <div className="pp-row"><span className="pp-monogram" aria-hidden="true">{jobs[0].mark}</span>
      <div><strong>{jobs[0].title} · {jobs[0].company}</strong><p>{jobs[0].mode} · Reporting and inventory</p></div></div>
    case 1: return <Choice label={`${candidate.name}’s saved versions`} value={version} options={candidate.versions} onChange={setVersion} />
    case 2: return <><p>Use documented experience from <strong>{version}</strong> to tailor a separate draft.</p>
      <div className="pp-callout"><span className="pp-kicker">Source note</span><p>Built inventory dashboards in Tableau for the Monday review.</p></div></>
    case 3: return <div className="pp-callout"><span className="pp-kicker">Employer question</span>
      <strong>What reporting experience can you bring?</strong><p>“I have three years of inventory reporting experience, including weekly Tableau dashboards.”</p>
      <p className="pp-meta">Python isn’t in the source resume. Leave it out.</p></div>
    case 4: return <ApplicationPacket version={version} />
    case 5: return <><p>Review complete. Approval applies only to this sample application.</p>
      <div className="pp-callout"><strong>{jobs[0].company} / {jobs[0].title}</strong><p>Resume: {version} · One reviewed answer</p></div></>
    case 6: return <><p>The planned workflow would submit an approved application only through a supported integration.</p>
      <div className="pp-callout"><span className="pp-kicker"><Icon name="shield" /> Simulation only</span><p>No integration is connected. Nothing is sent to an employer.</p></div></>
    case 7: return <div className="pp-callout"><span className="pp-kicker">{complete ? 'Sample tracker record' : 'Proposed tracker record'}</span>
      <strong>{jobs[0].title} · {jobs[0].company}</strong><p>Stage: Applied (simulated) · Resume: {version}</p></div>
  }
}

export function AutomationPreview() {
  const [step, setStep] = useState(0)
  const [version, setVersion] = useState(candidate.versions[0])
  const [complete, setComplete] = useState(false)
  const heading = useRef(null)
  const moveFocus = useRef(false)
  useEffect(() => {
    if (moveFocus.current) { heading.current?.focus(); moveFocus.current = false }
  }, [step, complete])
  function advance() {
    moveFocus.current = true
    if (complete) { setStep(0); setComplete(false); setVersion(candidate.versions[0]) }
    else if (step === workflow.length - 1) setComplete(true)
    else setStep(step + 1)
  }
  return <Frame title="Application automation" icon="settings">
    <ol className="pp-flow" aria-label="Planned application workflow">
      {workflow.map(([label], index) => <li key={label} aria-current={index === step && !complete ? 'step' : undefined}
        data-done={index < step || complete}><span aria-hidden="true">{index < step || complete ? <Icon name="check" /> : index + 1}</span>{label}</li>)}
    </ol>
    <div className="pp-workstep">
      <p className="pp-kicker">Guided simulation · {`${step + 1}`.padStart(2, '0')} / 08</p>
      <h4 ref={heading} tabIndex={-1}>{complete ? 'Sample status saved in this preview' : workflow[step][1]}</h4>
      <WorkflowContent step={step} version={version} setVersion={setVersion} complete={complete} />
    </div>
    <div className="pp-between">
      {!complete && <ChoiceButton disabled={step === 0} onClick={() => { moveFocus.current = true; setStep(step - 1) }}>Back</ChoiceButton>}
      <ChoiceButton primary onClick={advance}>{complete ? 'Restart preview' : workflow[step][2]} <span aria-hidden="true">→</span></ChoiceButton>
    </div>
  </Frame>
}

function RecordDetail({ item, onMove, id }) {
  return <div id={id} className="pp-record">
    <div className="pp-record-head"><div><p className="pp-kicker">Application detail</p><h4>{item.role} · {item.company}</h4></div>
      <Choice label="Move to stage" options={stages} value={item.stage} onChange={onMove} />
    </div>
    <dl className="pp-facts pp-record-facts">
      <Fact term="Date added">{item.added}</Fact><Fact term="Application date">{item.applied || 'Not recorded'}</Fact>
      <Fact term="Resume version">{item.version || 'Not selected'}</Fact><Fact term="Follow-up">{item.followUp || 'None planned'}</Fact>
      <Fact term="Interview">{item.interview || 'None scheduled'}</Fact><Fact term="Notes">{item.notes}</Fact>
    </dl>
  </div>
}

export function TrackerPreview() {
  const [items, setItems] = useState(records)
  const [stage, setStage] = useState(records[0].stage)
  const [selectedId, setSelectedId] = useState(records[0].id)
  const [notice, setNotice] = useState('')
  const id = useId()
  const selected = items.find(item => item.id === selectedId)
  function selectStage(next) {
    setStage(next); setSelectedId(items.find(item => item.stage === next)?.id ?? null); setNotice('')
  }
  function move(next) {
    setItems(current => current.map(item => item.id === selectedId ? { ...item, stage: next } : item))
    setStage(next); setNotice(`${selected.company} moved to ${next} in this preview.`)
  }
  return <Frame title="Application tracker" icon="grid">
    <div className="pp-between"><p className="pp-kicker">Pipeline board</p><span className="pp-meta">{items.length} sample applications</span></div>
    <label className="pp-field pp-stage-picker">Browse stage
      <select value={stage} onChange={event => selectStage(event.target.value)}>{stages.map(name =>
        <option key={name} value={name}>{name} ({items.filter(item => item.stage === name).length})</option>)}</select>
    </label>
    <div className="pp-board">{stages.map(name => {
      const lane = items.filter(item => item.stage === name)
      return <div className="pp-lane" key={name} data-visible={name === stage}>
        <div className="pp-lane-label"><strong>{name}</strong><span>{lane.length}</span></div>
        {lane.length ? lane.map(item => <button key={item.id} type="button" className="pp-ticket"
          aria-pressed={item.id === selectedId} aria-controls={id}
          onClick={() => { setSelectedId(item.id); setStage(name); setNotice('') }}>
          <strong>{item.company}</strong><span>{item.role}</span>
        </button>) : <p className="pp-vacant">No applications</p>}
      </div>
    })}</div>
    {selected ? <RecordDetail item={selected} onMove={move} id={id} />
      : <p id={id} className="pp-empty">Choose a stage with applications to inspect a record.</p>}
    <p className="pp-notice" role="status">{notice}</p>
  </Frame>
}

export function RecruiterPreview() {
  const [thread, setThread] = useState(threads[0])
  const [reminders, setReminders] = useState([])
  const active = reminders.includes(thread.id)
  const panelId = useId()
  return <Frame title="Recruiter correspondence" icon="document">
    <div className="pp-between"><p className="pp-kicker">Inbox</p><span className="pp-meta">{threads.length} sample threads</span></div>
    <div className="pp-mail">
      <div className="pp-threads" role="group" aria-label="Recruiter conversations">{threads.map(item =>
        <button type="button" className="pp-thread" key={item.id} aria-pressed={thread.id === item.id} aria-controls={panelId} onClick={() => setThread(item)}>
          <span className="pp-monogram" aria-hidden="true">{item.initials}</span>
          <span><strong>{item.from}</strong><span>{item.company}</span><small>{item.type}</small></span>
        </button>)}</div>
      <div id={panelId} className="pp-message">
        <p className="pp-meta">{thread.date} · {thread.role}</p>
        <h4>{thread.subject}</h4>
        <p>{thread.body}</p>
        <div className="pp-callout"><p className="pp-kicker"><Icon name="spark" /> Suggested reply · Draft only</p><p>{thread.reply}</p></div>
        <div className="pp-reminder"><div><p className="pp-kicker">Follow-up reminder</p>
          <p>{thread.reminder}</p></div>
          <ChoiceButton aria-label={`Set reminder for ${thread.company}`} aria-pressed={active}
            onClick={() => setReminders(ids => active ? ids.filter(id => id !== thread.id) : [...ids, thread.id])}>
            {active ? <><Icon name="check" /> Reminder set</> : 'Set reminder'}
          </ChoiceButton>
        </div>
      </div>
    </div>
    <p className="pp-meta">Reminders stay in this preview. No mailbox is connected and no messages are sent.</p>
  </Frame>
}
