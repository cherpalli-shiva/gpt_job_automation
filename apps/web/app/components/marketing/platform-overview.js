'use client'

import { useId, useRef, useState } from 'react'
import sample from '../../../lib/resume-demo.json'
import scores from '../../../lib/resume-demo-scores.json'
import { BrandMark } from '../brand'
import Icon from '../site-icon'
import { MarketingHeading } from './marketing-frame'
import './platform-overview.css'

const stages = [
  { label: 'Discover', icon: 'search', task: 'Shortlist a role', title: 'Find a role worth a closer look.', detail: 'Alex saved two openings. The analyst role at Harbor & Pine calls for weekly reporting, something Alex already does.' },
  { label: 'Match', icon: 'grid', task: 'Check the fit', title: 'Look past the job title.', detail: 'Compare the posting with Alex’s original resume. A missing skill is a gap to consider, not a keyword to add.' },
  { label: 'Enhance', icon: 'spark', task: 'Tailor a version', title: 'Bring the relevant work forward.', detail: 'Alex’s confirmed notes name the tools behind those weekly dashboards and the time they saved. Use those details to sharpen the bullet.' },
  { label: 'Review', icon: 'shield', task: 'Approve the wording', title: 'Decide what goes in the packet.', detail: 'Choose which bullet to include. Your choice carries into the sample application; the original resume stays unchanged.' },
  { label: 'Apply', icon: 'upload', task: 'Prepare to send', title: 'Check the application packet.', detail: 'See the role and the wording you chose in one place. Record a sample submission to add it to the tracker. Nothing is sent to an employer.' },
  { label: 'Track', icon: 'check', task: 'Plan the next step', title: 'See what needs attention next.', detail: 'Keep application status, interviews and follow-up notes together so you know where you left off.' },
]
const bullet = sample.bullets[1]
const proposed = bullet.proposed.map(([text]) => text).join('')
const { total: tailoredScore } = scores.confirmed.proposed

function WorkspaceBar({ title }) {
  return <div className="po-bar">
    <span className="po-bar-name"><BrandMark />{title}</span>
    <span className="po-sample">Sample workspace</span>
  </div>
}

function Monogram({ initials, alternate = false }) {
  return <span aria-hidden="true" className={`po-monogram${alternate ? ' po-monogram--alt' : ''}`}>{initials}</span>
}

function RoleRow({ alternate = false, children }) {
  return <div className="po-role-row">
    <Monogram initials={alternate ? 'AW' : 'HP'} alternate={alternate} />
    <div><strong>{alternate ? 'Business Analyst' : sample.target}</strong><small>{alternate ? 'Alder Works' : sample.targetEmployer}</small></div>
    {children}
  </div>
}

export function PlatformDashboard() {
  return <figure className="po-dashboard" aria-label="ApplyRix sample application dashboard">
    <WorkspaceBar title="Workspace overview" />
    <div className="po-dash-body">
      <div className="po-dash-title"><span className="po-kicker">Application tracker</span><strong>Your search at a glance</strong></div>
      <dl className="po-stats">
        <div><dt>Saved jobs</dt><dd>06</dd></div>
        <div><dt>Submitted</dt><dd>04</dd></div>
        <div><dt>Interviews</dt><dd>01</dd></div>
      </dl>
      <div className="po-dash-spotlight">
        <div className="po-dash-label"><span className="po-kicker">In focus</span><span className="po-chip"><Icon name="spark" />Resume enhanced</span></div>
        <RoleRow />
        <div className="po-match-line"><span>Tailored resume match</span><strong>{tailoredScore}<small> / 100</small></strong></div>
        <div className="po-meter" aria-hidden="true"><span style={{ width: `${tailoredScore}%` }} /></div>
      </div>
      <div>
        <p className="po-kicker">Recent activity</p>
        <ul className="po-activity" role="list">
          <li><span className="po-event-dot" /><span><b>Interview scheduled</b> · Alder Works</span><small>Today</small></li>
          <li><span className="po-event-dot" /><span><b>Application submitted</b> · Juniper Labs</span><small>Mon</small></li>
        </ul>
      </div>
    </div>
  </figure>
}

export function PlatformWorkflow({ id = 'workflow', heading = 'From a saved role to a next step.', intro = 'Follow one opportunity through the ApplyRix platform preview.' } = {}) {
  return <section className="mk-section po-workflow" id={id} aria-labelledby={`${id}-heading`}>
    <div className="mk-container" data-mk-reveal>
      <MarketingHeading id={`${id}-heading`} label="How it works" title={heading} description={intro} />
      <ol className="po-workflow-steps" role="list">
        {stages.map(({ label, task, icon }, i) => <li key={label} data-mk-stagger>
          <span className="po-step-icon"><Icon name={icon} /></span>
          <div><small>0{i + 1}</small><strong>{label}</strong><p>{task}</p></div>
        </li>)}
      </ol>
    </div>
  </section>
}

// Each tab owns a single named panel. Focus follows keyboard selection and the guided next/previous actions.
function useTabGroup(count) {
  const prefix = useId()
  const [active, setActive] = useState(0)
  const refs = useRef([])
  function choose(index, focus = false) {
    setActive(index)
    if (focus) refs.current[index]?.focus()
  }
  function tab(index) {
    return {
      id: `${prefix}-tab-${index}`, 'aria-selected': active === index, 'aria-controls': `${prefix}-panel-${index}`,
      tabIndex: active === index ? 0 : -1, role: 'tab', type: 'button',
      ref: node => { refs.current[index] = node },
      onClick: () => choose(index),
      onKeyDown: event => {
        const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
        const offset = rtl ? -1 : 1
        let next
        switch (event.key) {
          case 'ArrowRight': next = (index + offset + count) % count; break
          case 'ArrowLeft': next = (index - offset + count) % count; break
          case 'Home': next = 0; break
          case 'End': next = count - 1; break
          default: return
        }
        event.preventDefault()
        choose(next, true)
      },
    }
  }
  function panel(index) {
    return { id: `${prefix}-panel-${index}`, 'aria-labelledby': `${prefix}-tab-${index}`, role: 'tabpanel', hidden: active !== index, tabIndex: 0 }
  }
  return { active, choose, tab, panel }
}

function Artifact({ label, children }) {
  return <div className="po-artifact"><p className="po-artifact-label">{label}</p>{children}</div>
}

function StageView({ index, enhanced, review, submitted, submit, groupName }) {
  switch (index) {
    case 0:
      return <Artifact label="Saved opportunities">
        <RoleRow><span className="po-chip">In focus</span></RoleRow>
        <RoleRow alternate />
      </Artifact>
    case 1:
      return <Artifact label="Resume · Skills coverage">
        <p className="po-fraction"><strong>{scores.unconfirmed.original.present_skills.length}</strong> / {scores.skills.length} skills matched</p>
        <div className="po-meter" aria-hidden="true"><span style={{ width: `${100 * scores.unconfirmed.original.present_skills.length / scores.skills.length}%` }} /></div>
        <p><b>In the resume:</b> {scores.unconfirmed.original.present_skills.join(', ')}</p>
        <p><b>Example gap:</b> Python</p>
      </Artifact>
    case 2:
      return <Artifact label="Resume Enhancer · Draft">
        <p><b>Original</b><br />{bullet.original}</p>
        <p className="po-excerpt"><b>With confirmed evidence</b><br />{proposed}</p>
      </Artifact>
    case 3:
      return <Artifact label="Wording review">
        <fieldset className="po-review">
          <legend>Include in the tailored resume</legend>
          {[[true, 'Use proposed wording', proposed], [false, 'Keep original wording', bullet.original]].map(([value, label, text]) =>
            <label key={label} data-chosen={value === enhanced}>
              <input type="radio" name={groupName} checked={value === enhanced} onChange={() => review(value)} />
              <span><b>{label}</b><small>{text}</small></span>
            </label>)}
        </fieldset>
      </Artifact>
    case 4:
      return <Artifact label="Application packet">
        <RoleRow />
        <p className="po-excerpt"><b>{enhanced ? 'Tailored wording' : 'Original wording'}</b><br />{enhanced ? proposed : bullet.original}</p>
        <button type="button" className="po-record po-js" onClick={() => submit(!submitted)}>
          <Icon name={submitted ? 'check' : 'upload'} /> {submitted ? 'Undo sample submission' : 'Record sample submission'}
        </button>
        <span className="visually-hidden" aria-live="polite">{submitted ? 'Sample application marked as submitted.' : 'Sample packet ready.'}</span>
      </Artifact>
    case 5:
      return <Artifact label="Application tracker">
        <RoleRow><span className={`po-chip${submitted ? ' po-chip--good' : ''}`}>{submitted ? 'Submitted' : 'Ready to apply'}</span></RoleRow>
        <RoleRow alternate><span className="po-chip">Interview</span></RoleRow>
        <p className="po-excerpt"><b>Next up · Alder Works</b><br />Prepare dashboard examples for the team interview.</p>
      </Artifact>
    default: return null
  }
}

const noScriptStyle = `
  .po-js, .po-tour .po-js, .po-library .po-js { display: none !important; }
  .po-tour .po-stage[hidden], .po-library > [role=tabpanel][hidden] { display: block !important; }
  .po-tour .po-stage + .po-stage, .po-library > [role=tabpanel] + [role=tabpanel] { margin-top: 1.5rem; }
  .po-review input { display: none; }
`

export function PlatformTour() {
  const tabs = useTabGroup(stages.length)
  const groupName = useId()
  const [enhanced, setEnhanced] = useState(true)
  const [submitted, submit] = useState(false)
  const last = tabs.active === stages.length - 1

  function review(choice) {
    setEnhanced(choice)
    // A changed packet is a fresh draft; don't show the previous packet's submitted status.
    submit(false)
  }
  function next() {
    if (last) {
      setEnhanced(true)
      submit(false)
    }
    tabs.choose(last ? 0 : tabs.active + 1, true)
  }
  return <div className="po-tour">
    <noscript><style>{noScriptStyle}</style></noscript>
    <WorkspaceBar title="Platform walkthrough" />
    <div className="po-tour-body">
      <div className="po-stage-tabs po-js" role="tablist" aria-label="Platform tour stages">
        {stages.map(({ label }, i) => <button key={label} {...tabs.tab(i)}><small aria-hidden="true">0{i + 1}</small>{label}</button>)}
      </div>
      {stages.map(({ label, title, detail }, i) => <div className="po-stage" {...tabs.panel(i)} key={label}>
        <div className="po-stage-grid">
          <div className="po-narrative">
            <p className="po-kicker">0{i + 1} / 06 · {label}</p>
            <h3>{title}</h3>
            <p>{detail}</p>
          </div>
          <StageView index={i} enhanced={enhanced} submitted={submitted} submit={submit} review={review} groupName={groupName} />
        </div>
      </div>)}
      <div className="po-tour-actions po-js">
        <button className="mk-button-secondary" type="button" disabled={!tabs.active} onClick={() => tabs.choose(tabs.active - 1, true)}>
          <span aria-hidden="true">←</span> Previous
        </button>
        <button type="button" onClick={next}>{last ? 'Start over' : `Next: ${stages[tabs.active + 1].label}`} <span aria-hidden="true">→</span></button>
      </div>
    </div>
  </div>
}

// Accept the existing detailed Resume Enhancer demo as a slot so home doesn't import it through the platform preview.
export function TourLibrary({ children }) {
  const tabs = useTabGroup(2)
  return <div className="po-library">
    <noscript><style>{noScriptStyle}</style></noscript>
    <div className="po-library-tabs po-js" role="tablist" aria-label="Choose a demonstration">
      <button {...tabs.tab(0)}><Icon name="grid" /> Platform tour</button>
      <button {...tabs.tab(1)}><Icon name="document" /> Resume Enhancer</button>
    </div>
    <div {...tabs.panel(0)}><PlatformTour /></div>
    <div {...tabs.panel(1)}>{children}</div>
  </div>
}
