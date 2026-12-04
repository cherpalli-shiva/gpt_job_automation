'use client'

import { useEffect, useId, useRef, useState } from 'react'
import SiteIcon from '../site-icon'
import './product-demos.css'

const sample = {
  candidate: 'Alex Morgan',
  role: 'Data Analyst',
  employer: 'Juniper Supply Co.',
  target: 'Senior Data Analyst',
  targetEmployer: 'Harbor & Pine',
  original: 48,
  enhanced: 86,
  skills: ['SQL', 'Excel', 'Dashboards', 'Data quality'],
  clarified: ['Tableau', 'KPI definition', 'Stakeholder communication'],
  missing: ['Python'],
  evidence: 'Built Tableau dashboards, defined the KPIs, and cut weekly reporting from 5 to 2 hours. Validated Excel data before publishing and briefed three operations leads on exceptions.',
  bullets: [
    {
      original: 'Created reports and dashboards for weekly operations meetings.',
      enhanced: [
        ['Built ', false], ['Tableau dashboards', true], [' and ', false], ['defined KPIs', true],
        [' for weekly operations reviews, cutting reporting time from ', false], ['5 to 2 hours', true], ['.', false],
      ],
      reason: 'Names the tool and the work, then quantifies the result using the sample’s own notes.',
      keywords: 'Tableau · KPI definition',
    },
    {
      original: 'Shared updates and checked spreadsheet data.',
      enhanced: [
        ['Validated Excel source data', true], [' before publishing weekly reports and ', false],
        ['briefed three operations leads', true], [' on exceptions.', false],
      ],
      reason: 'Explains what the analyst checked and who used the findings.',
      keywords: 'Data quality · Stakeholder communication',
    },
  ],
}

const skillCount = sample.skills.length + sample.clarified.length + sample.missing.length
const matchedCount = sample.skills.length + sample.clarified.length
const scoreGain = sample.enhanced - sample.original
const breakdown = [
  { label: 'Skills & keywords', before: 20, after: 34, max: 40 },
  { label: 'Experience relevance', before: 14, after: 23, max: 25 },
  { label: 'Impact & evidence', before: 8, after: 16, max: 20 },
  { label: 'Clarity & structure', before: 6, after: 13, max: 15 },
]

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

const exportText = [
  'APPLYRIX · FICTIONAL RESUME SAMPLE',
  `Tailored for ${sample.target} at ${sample.targetEmployer}`,
  '',
  sample.candidate,
  `${sample.role} | ${sample.employer}`,
  '',
  'EXPERIENCE',
  ...sample.bullets.map(({ enhanced }) => `- ${enhanced.map(([text]) => text).join('')}`),
  '',
  `SKILLS: ${[...sample.skills, ...sample.clarified].join(', ')}`,
].join('\n')
const exportUrl = `data:text/plain;charset=utf-8,${encodeURIComponent(exportText)}`

const fallbackStyles = `
  .ar-demo .ar-demo-tablist, .ar-demo .ar-demo-branch, .ar-demo .ar-demo-tour-actions { display: none; }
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

function ScorePair() {
  return <div className="ar-demo-score-pair">
    <Ring label="Original" value={sample.original} />
    <div className="ar-demo-score-delta">
      <span className="ar-demo-score-arrow"><Arrow /></span>
      <span className="ar-demo-chip ar-demo-chip--good">+{scoreGain} points</span>
    </div>
    <Ring label="Enhanced" value={sample.enhanced} enhanced />
  </div>
}

function MatchStats() {
  return <dl className="ar-demo-stats">
    <div><dt>Keyword coverage</dt><dd>
      <span>{sample.skills.length}/{skillCount}</span><Arrow /><span className="ar-demo-sr"> to </span><span>{matchedCount}/{skillCount}</span>
    </dd></div>
    <div><dt>Bullets revised</dt><dd>{sample.bullets.length}</dd></div>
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
  return <ul className="ar-demo-tags">
    {items.map(item => <li className={`ar-demo-chip ar-demo-chip--${tone}`} key={item}>{item}</li>)}
  </ul>
}

function EnhancedBullet({ bullet }) {
  return bullet.enhanced.map(([text, marked], index) => marked ? <mark key={index}>{text}</mark> : text)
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
        <p>{sample.bullets[0].original}</p>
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
  const [bullet] = sample.bullets
  return <div className="ar-demo ar-demo-frame ar-demo-bullet">
    <FrameHeader icon="document" title="Resume bullet comparison" />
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

function ScoreBreakdown() {
  return <div className="ar-demo-paper ar-demo-breakdown">
    <div className="ar-demo-breakdown-head">
      <p className="ar-demo-kicker">Score breakdown</p>
      <div className="ar-demo-legend"><span>Original</span><span>Enhanced</span></div>
    </div>
    <dl className="ar-demo-metrics">
      {breakdown.map(({ label, before, after, max }) => <div key={label}>
        <dt>{label}</dt>
        <dd>
          <div className="ar-demo-meter" aria-hidden="true">
            <span style={{ '--ar-demo-progress': `${before / max * 100}%` }} />
            <span style={{ '--ar-demo-progress': `${after / max * 100}%` }} />
          </div>
          <span className="ar-demo-metric-value"><span className="ar-demo-sr">Original </span>{before}<span aria-hidden="true"> → </span><span className="ar-demo-sr">, enhanced </span>{after}<span aria-hidden="true">/{max}</span><span className="ar-demo-sr"> out of {max}</span></span>
        </dd>
      </div>)}
    </dl>
  </div>
}

export function ScoreDemo() {
  const ref = useScoreEntrance()
  const [includeNotes, setIncludeNotes] = useState(false)
  const missing = includeNotes ? sample.missing : [...sample.clarified, ...sample.missing]
  return <div className="ar-demo ar-demo-frame ar-demo-score" ref={ref}>
    <FrameHeader icon="grid" title="Role match analysis" badge="Sample score" />
    <div className="ar-demo-score-layout">
      <div className="ar-demo-score-summary">
        <ScorePair />
        <MatchStats />
      </div>
      <ScoreBreakdown />
    </div>
    <div className="ar-demo-paper ar-demo-evidence-control">
      <label><input type="checkbox" checked={includeNotes} onChange={event => setIncludeNotes(event.target.checked)} />
        Include confirmed sample notes in the evidence review
      </label>
      <p>{sample.evidence}</p>
    </div>
    <div className="ar-demo-skills">
      <div><p className="ar-demo-kicker">Matched skills</p><Tags items={includeNotes ? [...sample.skills, ...sample.clarified] : sample.skills} tone="good" /></div>
      <div><p className="ar-demo-kicker">{includeNotes ? 'Still missing' : 'Not yet supported'}</p><Tags items={missing} tone="warn" /></div>
    </div>
    <div className="ar-demo-paper">
      <p className="ar-demo-kicker">Responsibility coverage</p>
      <p>{includeNotes ? 'Dashboard ownership, KPI definition, and stakeholder briefings have evidence in the sample notes.' : 'Weekly reporting has evidence. Dashboard ownership and KPI definition need more context.'}</p>
    </div>
    <p className="ar-demo-disclaimer">Illustrative scores only. The sample breakdown is not the live scoring model, an employer ATS result, or a predicted outcome.</p>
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
      return <>
        <p>The tour starts with a fictional resume and notes that support the edits.</p>
        <div className="ar-demo-tour-grid">
          <div className="ar-demo-paper">
            <p className="ar-demo-kicker"><SiteIcon name="document" /> Original resume</p>
            <p className="ar-demo-project-title"><strong>{sample.candidate}</strong><br /><span>{sample.role} · {sample.employer}</span></p>
            <ul className="ar-demo-copy-list">{sample.bullets.map(bullet => <li key={bullet.original}>{bullet.original}</li>)}</ul>
          </div>
          <div className="ar-demo-paper ar-demo-paper--enhanced">
            <p className="ar-demo-kicker">Experience notes</p>
            <p>{sample.evidence}</p>
            <Tags items={sample.skills} />
          </div>
        </div>
      </>
    case 1:
      return <>
        <p>The job description gives the comparison a specific role to work against.</p>
        <div className="ar-demo-paper">
          <p className="ar-demo-kicker"><SiteIcon name="search" /> Target posting</p>
          <p className="ar-demo-project-title"><strong>{sample.target}</strong> <span>· {sample.targetEmployer}</span></p>
          <p>Build Tableau dashboards with SQL and Excel, define KPIs, and communicate findings to stakeholders. The team also looks for data quality and Python skills.</p>
          <Tags items={[...sample.skills, ...sample.clarified, ...sample.missing]} />
        </div>
      </>
    case 2:
      return <>
        <p>The original resume names {sample.skills.length} of the {skillCount} target skills. The sample notes support three more; Python has no supporting evidence.</p>
        <div className="ar-demo-tour-grid">
          <div className="ar-demo-paper">
            <p className="ar-demo-kicker"><SiteIcon name="check" /> Already in the resume</p>
            <Tags items={sample.skills} tone="good" />
          </div>
          <div className="ar-demo-paper ar-demo-paper--enhanced">
            <p className="ar-demo-kicker"><SiteIcon name="spark" /> Can be made explicit</p>
            <Tags items={sample.clarified} />
            <p className="ar-demo-keyword"><strong>Unmatched:</strong> <span className="ar-demo-chip ar-demo-chip--warn">{sample.missing.join(', ')}</span></p>
          </div>
        </div>
      </>
    case 3:
      return <>
        <p>Two revised bullets increase the sample match by {scoreGain} points. The unsupported skill stays out.</p>
        <div className="ar-demo-tour-grid">
          <div className="ar-demo-score-summary"><ScorePair /><MatchStats /></div>
          <ScoreBreakdown />
        </div>
      </>
    case 4:
      return <>
        <p>Compare the original and the suggested wording. Highlights show where the supported details were added or clarified.</p>
        <ol className="ar-demo-change-list">
          {sample.bullets.map(bullet => <li className="ar-demo-paper" key={bullet.original}>
            <div className="ar-demo-tour-grid">
              <div><p className="ar-demo-kicker">Original</p><p>{bullet.original}</p></div>
              <div><p className="ar-demo-kicker">Enhanced</p><p><EnhancedBullet bullet={bullet} /></p></div>
            </div>
            <p className="ar-demo-reason"><strong>Why it changed:</strong> {bullet.reason}</p>
          </li>)}
        </ol>
      </>
    case 5:
      return <>
        <p>The tailored sample includes both revised bullets. The original resume stays unchanged.</p>
        <div className="ar-demo-paper ar-demo-export">
          <span className="ar-demo-icon"><SiteIcon name="document" /></span>
          <div><p className="ar-demo-project-title"><strong>{sample.candidate} · Tailored resume</strong></p><p>{sample.target} · Plain text (.txt)</p></div>
          <a className="ar-demo-primary" href={exportUrl} download="applyrix-sample-resume.txt">Download sample <Arrow /></a>
        </div>
      </>
    default: return null
  }
}

export function ProductTour() {
  const tabs = useTabs(stages.length)
  const last = tabs.index === stages.length - 1
  return <div className="ar-demo ar-demo-frame ar-demo-tour">
    <FrameHeader icon="spark" title="Resume Enhancer walkthrough" badge="Sample data" />
    <TabList tabs={tabs} items={stages} label="Product tour stages" className="ar-demo-tour-tabs" number />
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
