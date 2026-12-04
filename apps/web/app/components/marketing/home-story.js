import Icon from '../site-icon'

const trust = [
  ['document', 'Original preserved', 'Edits are saved as separate versions.'],
  ['check', 'You approve changes', 'Review the wording before you save.'],
  ['search', 'Evidence first', 'Compare against documented experience.'],
  ['download', 'PDF and DOCX', 'Import readable files and export saved versions.'],
  ['shield', 'Private workspace', 'Saved resumes require an account.'],
]

const audiences = [
  ['Students & recent graduates', 'Turn coursework, projects, and internships into specific examples for an entry-level role.'],
  ['Experienced professionals', 'Bring the most relevant responsibilities forward without rewriting your complete history.'],
  ['Career changers', 'Treat transferable skills as a starting point. Add supporting context where the connection isn’t obvious.'],
  ['Technology professionals', 'Compare the tools you’ve used with the stack in the posting and spot gaps before you apply.'],
  ['International job seekers', 'Clarify local terminology without overstating credentials, eligibility, or work history.'],
]

export function TrustStrip() {
  return <section className="mk-trust" aria-labelledby="trust-title">
    <div className="mk-container">
      <h2 id="trust-title" className="mk-trust-title">Your experience. Your control.</h2>
      <ul>{trust.map(([icon, title, caption]) =>
        <li key={title}><span className="mk-trust-icon"><Icon name={icon} /></span>
          <div><strong>{title}</strong><p>{caption}</p></div></li>)}</ul>
    </div>
  </section>
}

export function Audiences() {
  return <section className="mk-section mk-section--white" aria-labelledby="audiences-title">
    <div className="mk-container mk-audience-grid" data-mk-reveal>
      <div className="mk-heading">
        <p className="mk-eyebrow">Built for different paths</p>
        <h2 id="audiences-title">Make the experience you have count.</h2>
        <p>Every career takes a different route. Start with the one you’ve already earned, then explain it in the language of the role.</p>
        <a className="mk-link" href="/resources">Explore practical guides <span aria-hidden="true">→</span></a>
      </div>
      <ul className="mk-audiences" role="list">
        {audiences.map(([title, detail], i) => <li key={title}>
          <span aria-hidden="true">{`0${i + 1}`}</span><div><h3>{title}</h3><p>{detail}</p></div>
        </li>)}
      </ul>
    </div>
  </section>
}

export function ComingNext() {
  return <section className="mk-section mk-section--compact" aria-labelledby="coming-title">
    <div className="mk-container mk-coming-next" data-mk-reveal>
      <div>
        <p className="mk-eyebrow">Where ApplyRix is headed</p>
        <h2 id="coming-title">A better resume is the first step.</h2>
        <p>Resume Enhancer is our focus today. Job Application Automation and Email Automation are planned to help organize the work that comes next.</p>
      </div>
      <a className="mk-button-secondary" href="/services">See the service roadmap <span aria-hidden="true">→</span></a>
    </div>
  </section>
}
