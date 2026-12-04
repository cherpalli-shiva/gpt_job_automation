'use client'

import { useEffect, useId, useRef, useState } from 'react'
import sample from '../../../lib/resume-demo.json'
import sampleScores from '../../../lib/resume-demo-scores.json'
import SiteIcon from '../site-icon'
import './product-demos.css'

const categoryLabels = {
  skills: 'Skills',
  experience: 'Experience',
  keywords: 'Keywords',
  tools: 'Tools',
  summary: 'Summary',
  structure: 'Structure',
  completeness: 'Completeness',
}
const originalSkills = sampleScores.unconfirmed.original.present_skills
const confirmedSkills = sampleScores.confirmed.proposed.present_skills
const addedSkills = confirmedSkills.filter(skill => !originalSkills.includes(skill))
const sampleNotes = sample.bullets.flatMap(bullet => bullet.evidence ? [bullet.evidence] : [])
const baselineChanges = sample.bullets.filter(bullet => !bullet.evidence)

const projects = [
  { label: 'Data Analyst', company: sample.targetEmployer, focus: 'Show how you built dashboards, defined KPIs, and made reporting faster.', tags: ['SQL', 'Tableau', 'KPI definition'] },
  { label: 'Business Analyst', company: 'Alder Works', focus: 'Show how you made weekly exceptions clear to the people deciding what to do next.', tags: ['Stakeholder communication', 'Requirements', 'Reporting'] },
  { label: 'Software Engineer', company: 'Cedarline Logistics', focus: 'Highlight the reporting and data quality work that transfers. Keep software delivery listed as a gap; the sample doesn’t support it.', tags: ['SQL', 'Data quality', 'Transferable experience'] },
]

const stages = [
  { label: 'Input', title: 'Start with the original resume', icon: 'document' },
  { label: 'Job', title: 'Add a target job description', icon: 'search' },
  { label: 'Analysis', title: 'See where the resume matches', icon: 'grid' },
  { label: 'Results', title: 'See the impact of the edits', icon: 'spark' },
  { label: 'Changes', title: 'Review the wording changes', icon: 'check' },
  { label: 'Export', title: 'Download the tailored sample', icon: 'document' },
]

const fallbackStyles = `
  .ar-demo .ar-demo-tablist, .ar-demo .ar-demo-branch, .ar-demo .ar-demo-tour-actions, .ar-demo .ar-demo-tour-progress, .ar-demo .ar-demo-confirm { display: none; }
  .ar-demo .ar-demo-tabpanel[data-active] { display: grid !important; }
`

function FrameHeader({ icon, title, badge }) {
  return <div className="ar-demo-header">
    <span className="ar-demo-icon"><SiteIcon name={icon} /></span>
    <div className="ar-demo-heading">
      <strong>{title}</strong>
    </div>
    {badge && <span className="ar-demo-chip ar-demo-chip--brand">{badge}</span>}
  </div>
}

function Arrow({ back = false, className = '' }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={back ? 'M20 12H4m7-7-7 7 7 7' : 'M4 12h16m-7-7 7 7-7 7'} />
  </svg>
}

function Ring({ label, value, enhanced = false }) {
  const gradient = useId()
  return <div className={`ar-demo-ring-item${enhanced ? ' ar-demo-ring-item--enhanced' : ''}`}>
    <span className="ar-demo-ring-label">{label}</span>
    <div className="ar-demo-ring">
      <svg viewBox="0 0 88 88" aria-hidden="true" focusable="false">
        {enhanced && <defs>
          <linearGradient id={gradient} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop className="ar-demo-ring-stop-start" offset="0%" />
            <stop className="ar-demo-ring-stop-end" offset="100%" />
          </linearGradient>
        </defs>}
        <circle className="ar-demo-ring-track" cx="44" cy="44" r="37" />
        <circle className="ar-demo-ring-arc" cx="44" cy="44" r="37" pathLength="100"
          transform="rotate(-90 44 44)" style={{ '--ar-demo-score': value, ...(enhanced && { stroke: `url(#${gradient})` }) }} />
      </svg>
      <strong className="ar-demo-ring-number">{value}<span className="ar-demo-sr"> out of 100</span></strong>
    </div>
  </div>
}

function ScorePair({ scores = sampleScores.confirmed }) {
  const delta = scores.proposed.total - scores.original.total
  return <div className="ar-demo-score-pair">
    <Ring label="Original" value={scores.original.total} />
    <div className="ar-demo-score-delta">
      <span className="ar-demo-score-arrow"><Arrow /></span>
      <span className={`ar-demo-chip ar-demo-chip--${delta > 0 ? 'good' : 'brand'}`}>{delta > 0 ? '+' : ''}{delta} points</span>
    </div>
    <Ring label="Proposed" value={scores.proposed.total} enhanced />
  </div>
}

function MatchStats({ proposed, changeCount }) {
  return <dl className="ar-demo-stats">
    <div><dt>Skills matched</dt><dd>{proposed.present_skills.length}/{sampleScores.skills.length}</dd></div>
    <div><dt>Suggested edits</dt><dd>{changeCount}</dd></div>
  </dl>
}

// Keep the values visible from the first paint. Only the decorative arcs and bars animate.
function useScoreEntrance() {
  const ref = useRef(null)
  useEffect(() => {
    const node = ref.current
    if (!node || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      node.setAttribute('data-score-entered', '')
      observer.disconnect()
    }, { threshold: .12 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return ref
}

function Tags({ items, tone = 'brand' }) {
  return <ul className="ar-demo-tags" role="list">
    {items.map(item => <li className={`ar-demo-chip ar-demo-chip--${tone}`} key={item}>{item}</li>)}
  </ul>
}

function EnhancedBullet({ bullet }) {
  return bullet.proposed.map(([text, marked], index) => marked ? <mark key={index}>{text}</mark> : text)
}

function useTabs(count) {
  const id = useId()
  const [index, setIndex] = useState(0)
  const buttons = useRef([])
  function select(next, focus = false) {
    setIndex(next)
    if (focus) buttons.current[next]?.focus()
  }
  function onKeyDown(event, current) {
    let next
    const direction = window.getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1
    switch (event.key) {
      case 'ArrowRight': next = (current + direction + count) % count; break
      case 'ArrowLeft': next = (current - direction + count) % count; break
      case 'Home': next = 0; break
      case 'End': next = count - 1; break
      default: return
    }
    event.preventDefault()
    select(next, true)
  }
  return { id, index, buttons, select, onKeyDown }
}

function TabList({ tabs, items, label, className = '', number = false }) {
  return <>
    <noscript><style>{fallbackStyles}</style></noscript>
    <div className={`ar-demo-tablist ${className}`} role="tablist" aria-label={label}>
      {items.map(({ label: name, icon }, index) => <button
        key={name}
        type="button"
        className="ar-demo-tab"
        id={`${tabs.id}-tab-${index}`}
        role="tab"
        aria-selected={tabs.index === index}
        aria-controls={`${tabs.id}-panel-${index}`}
        tabIndex={tabs.index === index ? 0 : -1}
        ref={element => { tabs.buttons.current[index] = element }}
        onClick={() => tabs.select(index)}
        onKeyDown={event => tabs.onKeyDown(event, index)}
      >
        {number && <span className="ar-demo-step-number" aria-hidden="true">{index + 1}</span>}
        {icon && !number && <SiteIcon name={icon} />}
        <span>{name}</span>
      </button>)}
    </div>
  </>
}

function TabPanel({ tabs, index, children, className = '' }) {
  return <div className={`ar-demo-tabpanel ${className}`} data-active={tabs.index === index}
    id={`${tabs.id}-panel-${index}`} role="tabpanel" aria-labelledby={`${tabs.id}-tab-${index}`} tabIndex={0}>
    {children}
  </div>
}

export function HeroDemo() {
  return <div className="ar-demo ar-demo-frame ar-demo-hero">
    <FrameHeader icon="spark" title="Resume match preview" badge="Sample data" />
    <div className="ar-demo-hero-score">
      <p className="ar-demo-eyebrow">Match score</p>
      <ScorePair />
    </div>
    <div className="ar-demo-hero-context">
      <div className="ar-demo-context-card">
        <p className="ar-demo-kicker"><SiteIcon name="document" /> Original experience</p>
        <p>{sample.bullets[1].original}</p>
      </div>
      <div className="ar-demo-context-card ar-demo-context-card--target">
        <p className="ar-demo-kicker"><SiteIcon name="search" /> Target role</p>
        <p><strong>{sample.target}</strong><br />{sample.targetEmployer} · Tableau &amp; KPIs</p>
      </div>
    </div>
  </div>
}

const bulletVersions = [{ label: 'Original', icon: 'document' }, { label: 'Enhanced', icon: 'spark' }]

export function BulletDemo() {
  const tabs = useTabs(bulletVersions.length)
  const bullet = sample.bullets[1]
  return <div className="ar-demo ar-demo-frame ar-demo-bullet">
    <FrameHeader icon="document" title="Resume bullet comparison" badge="Confirmed example" />
    <TabList tabs={tabs} items={bulletVersions} label="Resume bullet versions" className="ar-demo-segmented" />
    <TabPanel tabs={tabs} index={0} className="ar-demo-paper ar-demo-bullet-panel">
      <p className="ar-demo-kicker">Original bullet</p>
      <p className="ar-demo-bullet-text">{bullet.original}</p>
      <p className="ar-demo-reason"><strong>What’s missing:</strong> The bullet doesn’t name the tool, the metrics, or the result.</p>
    </TabPanel>
    <TabPanel tabs={tabs} index={1} className="ar-demo-paper ar-demo-paper--enhanced ar-demo-bullet-panel">
      <p className="ar-demo-kicker">Enhanced bullet</p>
      <p className="ar-demo-bullet-text"><EnhancedBullet bullet={bullet} /></p>
      <p className="ar-demo-reason"><strong>Why it works:</strong> {bullet.reason}</p>
      <p className="ar-demo-keyword"><SiteIcon name="search" /> <strong>Keywords:</strong> {bullet.keywords}</p>
    </TabPanel>
  </div>
}

function ScoreBreakdown({ original, proposed }) {
  return <div className="ar-demo-paper ar-demo-breakdown">
    <div className="ar-demo-breakdown-head">
      <p className="ar-demo-kicker">Score breakdown</p>
      <div className="ar-demo-legend"><span>Original</span><span>Proposed</span></div>
    </div>
    <dl className="ar-demo-metrics">
      {Object.entries(categoryLabels).map(([category, label]) => {
        const { points: before } = original.categories[category]
        const { points: after, maximum } = proposed.categories[category]
        return <div key={category} data-category={category}>
          <dt>{label}</dt>
          <dd>
            <div className="ar-demo-meter" aria-hidden="true">
              <span style={{ '--ar-demo-progress': `${before / maximum * 100}%` }} />
              <span style={{ '--ar-demo-progress': `${after / maximum * 100}%` }} />
            </div>
            <span className="ar-demo-metric-value"><span className="ar-demo-sr">Original: </span>{before}<span aria-hidden="true"> → </span><span className="ar-demo-sr">, proposed: </span>{after}<span aria-hidden="true">/{maximum}</span><span className="ar-demo-sr"> out of {maximum}</span></span>
          </dd>
        </div>
      })}
    </dl>
  </div>
}

function ScoreOverview({ scores, changeCount }) {
  return <div className="ar-demo-score-layout">
    <div className="ar-demo-score-summary">
      <ScorePair scores={scores} />
      <MatchStats proposed={scores.proposed} changeCount={changeCount} />
    </div>
    <ScoreBreakdown {...scores} />
  </div>
}

function SkillsCoverage({ proposed, confirmed = false }) {
  const matched = proposed.present_skills
  const unsupported = sampleScores.skills.filter(skill => !matched.includes(skill))
  return <div className="ar-demo-skills">
    <section className="ar-demo-paper">
      <h3 className="ar-demo-kicker"><SiteIcon name="check" /> Matched skills</h3>
      <Tags items={matched} tone="good" />
    </section>
    <section className="ar-demo-paper">
      <h3 className="ar-demo-kicker"><SiteIcon name="search" /> {confirmed ? 'Still missing' : 'Not yet supported'}</h3>
      <Tags items={unsupported} tone="warn" />
    </section>
  </div>
}

function ResponsibilityCoverage({ proposed }) {
  return <div className="ar-demo-paper ar-demo-responsibilities">
    <h3 className="ar-demo-kicker">Responsibility coverage</h3>
    <ul role="list">
      {sampleScores.responsibilities.map(responsibility => {
        const supported = proposed.responsibility_hits.includes(responsibility)
        return <li key={responsibility}>
          <span><SiteIcon name={supported ? 'check' : 'search'} />{responsibility}</span>
          <span className={`ar-demo-chip ar-demo-chip--${supported ? 'good' : 'warn'}`}>{supported ? 'Supported' : 'Not supported'}</span>
        </li>
      })}
    </ul>
  </div>
}

function SuggestedChanges({ bullets, compact = false }) {
  return <ol className="ar-demo-change-list">
    {bullets.map(bullet => <li className="ar-demo-paper" key={bullet.original}>
      <div className="ar-demo-tour-grid">
        {!compact && <div><p className="ar-demo-kicker">Original</p><p>{bullet.original}</p></div>}
        <div><p className="ar-demo-kicker">{compact ? bullet.keywords : 'Proposed'}</p><p><EnhancedBullet bullet={bullet} /></p></div>
      </div>
      {!compact && <p className="ar-demo-reason">{bullet.reason}</p>}
    </li>)}
  </ol>
}

export function ScoreDemo() {
  const ref = useScoreEntrance()
  const [includeNotes, setIncludeNotes] = useState(false)
  const scores = sampleScores[includeNotes ? 'confirmed' : 'unconfirmed']
  const changes = includeNotes ? sample.bullets : baselineChanges
  return <div className="ar-demo ar-demo-frame ar-demo-score" ref={ref}>
    <FrameHeader icon="grid" title="Role match analysis" badge="Sample score" />
    <div className="ar-demo-paper ar-demo-evidence-control">
      <label className="ar-demo-confirm"><input type="checkbox" checked={includeNotes} onChange={event => setIncludeNotes(event.target.checked)} />
        Include confirmed sample notes
      </label>
      <details>
        <summary>Read Alex’s sample evidence</summary>
        <ul className="ar-demo-copy-list">{sampleNotes.map(note => <li key={note}>{note}</li>)}</ul>
      </details>
    </div>
    <p role="status" className="ar-demo-sr">{`Proposed score ${scores.proposed.total} out of 100. ${scores.proposed.present_skills.length} of ${sampleScores.skills.length} skills matched. ${changes.length} suggested ${changes.length === 1 ? 'edit' : 'edits'}.`}</p>
    <ScoreOverview scores={scores} changeCount={changes.length} />
    <SkillsCoverage proposed={scores.proposed} confirmed={includeNotes} />
    <ResponsibilityCoverage proposed={scores.proposed} />
    <div className="ar-demo-suggestions"><h3 className="ar-demo-kicker">Suggested changes</h3><SuggestedChanges bullets={changes} compact /></div>
    <p className="ar-demo-disclaimer">Fictional example scored using the ApplyRix report categories. This is not an employer ATS score or an outcome prediction.</p>
  </div>
}

export function ProjectsDemo() {
  const tabs = useTabs(projects.length)
  return <div className="ar-demo ar-demo-frame ar-demo-projects">
    <FrameHeader icon="grid" title="Resume projects" />
    <div className="ar-demo-source"><span className="ar-demo-icon"><SiteIcon name="document" /></span>
      <span><strong>Original resume</strong><small>One source, kept unchanged</small></span>
    </div>
    <TabList tabs={tabs} items={projects} label="Role projects" className="ar-demo-branch" />
    {projects.map(({ label, company, focus, tags }, index) => <TabPanel tabs={tabs} index={index} key={label} className="ar-demo-paper ar-demo-project-panel">
      <p className="ar-demo-kicker">Tailored project</p>
      <p className="ar-demo-project-title"><strong>{label}</strong> <span>· {company}</span></p>
      <p>{focus}</p>
      <Tags items={tags} />
    </TabPanel>)}
  </div>
}

function TourStage({ index }) {
  switch (index) {
    case 0:
      return <div className="ar-demo-tour-grid">
        <div className="ar-demo-paper">
          <p className="ar-demo-kicker"><SiteIcon name="document" /> Original resume</p>
          <p className="ar-demo-project-title"><strong>{sample.candidate}</strong><br /><span>{sample.role} · {sample.employer}</span></p>
          <Tags items={originalSkills} />
        </div>
        <div className="ar-demo-paper ar-demo-paper--enhanced">
          <p className="ar-demo-kicker"><SiteIcon name="shield" /> Source preserved</p>
          <p>{sample.bullets[1].original}</p>
          <p>This wording stays in the original.</p>
        </div>
      </div>
    case 1:
      return <div className="ar-demo-paper">
        <p className="ar-demo-project-title"><strong>{sample.target}</strong> <span>· {sample.targetEmployer}</span></p>
        <div className="ar-demo-tour-grid">
          {Object.entries(sample.job).slice(0, 2).map(([group, skills]) => <div className="ar-demo-job-group" key={group}>
            <p className="ar-demo-kicker"><SiteIcon name="search" /> {group}</p>
            <Tags items={skills} />
          </div>)}
        </div>
      </div>
    case 2:
      return <>
        <SkillsCoverage proposed={sampleScores.unconfirmed.original} />
        <div className="ar-demo-paper ar-demo-paper--enhanced">
          <p className="ar-demo-kicker"><SiteIcon name="spark" /> Additional skills supported by Alex’s notes</p>
          <Tags items={addedSkills} />
        </div>
      </>
    case 3:
      return <>
        <p className="ar-demo-caption"><SiteIcon name="check" /> After sample evidence is confirmed</p>
        <ScoreOverview scores={sampleScores.confirmed} changeCount={sample.bullets.length} />
      </>
    case 4:
      return <SuggestedChanges bullets={sample.bullets.slice(1, 2)} />
    case 5:
      return <div className="ar-demo-paper ar-demo-export">
        <span className="ar-demo-icon"><SiteIcon name="document" /></span>
        <div><p className="ar-demo-project-title"><strong>{sample.candidate} · Tailored resume</strong></p><p>Fictional example with confirmed edits</p></div>
        <div className="ar-demo-export-actions">
          {['pdf', 'docx'].map((format, index) => {
            const filename = `applyrix-sample-resume.${format}`
            return <a key={format} className={index === 0 ? 'ar-demo-primary' : 'ar-demo-secondary'}
              href={`/samples/${filename}`} download={filename}><SiteIcon name="download" /> Download sample {format.toUpperCase()}</a>
          })}
        </div>
      </div>
    default: return null
  }
}

export function ProductTour() {
  const tabs = useTabs(stages.length)
  const last = tabs.index === stages.length - 1
  return <div className="ar-demo ar-demo-frame ar-demo-tour">
    <FrameHeader icon="spark" title="Resume Enhancer walkthrough" badge="Sample data" />
    <TabList tabs={tabs} items={stages} label="Product tour stages" className="ar-demo-tour-tabs" number />
    <div className="ar-demo-tour-progress" aria-hidden="true"><span style={{ '--ar-tour-progress': (tabs.index + 1) / stages.length }} /></div>
    {stages.map(({ title, icon }, index) => <TabPanel tabs={tabs} index={index} className="ar-demo-tour-panel" key={title}>
      <p className="ar-demo-kicker"><SiteIcon name={icon} /> Step {index + 1} of {stages.length}</p>
      <h3>{title}</h3>
      <TourStage index={index} />
    </TabPanel>)}
    <div className="ar-demo-tour-actions">
      <button className="ar-demo-secondary" type="button" disabled={tabs.index === 0} onClick={() => tabs.select(tabs.index - 1, true)}>
        <Arrow back /> Previous
      </button>
      <button className="ar-demo-primary" type="button" onClick={() => tabs.select(last ? 0 : tabs.index + 1, true)}>
        {last ? 'Start over' : `Next: ${stages[tabs.index + 1].label}`} <Arrow />
      </button>
    </div>
  </div>
}
