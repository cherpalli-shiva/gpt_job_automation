import { enabled, services } from '../../../lib/services'
import Icon from '../site-icon'
import './service-catalog.css'

const catalog = {
  'resume-enhancer': {
    description: 'Tailor your resume to a specific role using experience you can stand behind.',
    capabilities: ['Review imported resume sections', 'Compare your experience to a role', 'Save versions and export to PDF or DOCX'],
  },

}

const categoryPreviews = {
  'job-discovery': ['Sample shortlist', 'A search for hybrid analytics roles returns Analytics Engineer at Alder Works and BI Developer at Finch Harbor in this fictional shortlist.'],
  'job-matching': ['Sample match', 'The fictional analyst’s SQL reporting supports the Finch Harbor role. Snowflake is a gap to discuss before applying.'],
  'recruiter-communication': ['Sample recruiter draft', 'Hi Morgan, thank you for arranging the technical screen. I can meet on May 19 and would be happy to discuss my reporting work at Alder Works.'],
}

const serviceIconPaths = {
  briefcase: 'M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2 M5 7h14a2 2 0 0 1 2 2v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a2 2 0 0 1 2-2z M3 12c6 3 12 3 18 0 M12 13v3',
  mail: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z M3 7l9 6 9-6',
}

function ServiceIcon({ name }) {
  const path = serviceIconPaths[name]
  if (!path) return <Icon name={name === 'document' ? name : 'grid'} />
  return <svg className="site-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={path} />
  </svg>
}

function ServiceIllustration({ service }) {
  if (!['resume-enhancer', 'application-tracker', 'recruiter-communication'].includes(service)) return null
  return <div className="sc-illustration" aria-hidden="true">
    {service === 'resume-enhancer' ? <div className="sc-art sc-art-review">
      <div className="sc-art-sheet">
        <span><Icon name="document" /> Resume review</span>
        <i /><i />
      </div>
      <div className="sc-art-match"><Icon name="check" /> Evidence found</div>
    </div> : service === 'application-tracker' ? <div className="sc-art sc-art-pipeline">
      <div><span>Saved</span><i /><i /></div>
      <div><span>Applied</span><i /></div>
      <div><span>Interview</span><i /></div>
    </div> : <div className="sc-art sc-art-email">
      <div className="sc-art-sheet">
        <span><ServiceIcon name="mail" /> Follow-up draft</span>
        <i /><i />
      </div>
      <div className="sc-art-reply"><ServiceIcon name="mail" /></div>
    </div>}
  </div>
}

function ServiceCard({ service }) {
  const copy = catalog[service.id]
  const available = enabled(service)
  const name = copy?.name ?? service.name
  const status = available
    ? (service.status === 'development' ? 'Preview' : 'Available')
    : (service.status === 'coming-soon' ? 'Coming soon' : 'Unavailable')

  return <article className="sc-card" data-service={service.id} data-available={available} data-mk-stagger>
    <ServiceIllustration service={service.id} />
    <div className="sc-card-content">
      <div className="sc-card-meta">
        <span className="sc-service-icon"><ServiceIcon name={service.icon} /></span>
        <span className="sc-status">{status}</span>
      </div>
      <h3>{name}</h3>
      <p className="sc-card-description">{copy?.description ?? service.description}</p>
      {copy?.capabilities && (service.status === 'coming-soon' && !available
        ? <details className="sc-planned">
          <summary>Planned capabilities</summary>
          <ul className="sc-capabilities">{copy.capabilities.map(item => <li key={item}>{item}</li>)}</ul>
        </details>
        : <ul className="sc-capabilities" aria-label="Capabilities">{copy.capabilities.map(item =>
          <li key={item}><Icon name="check" />{item}</li>
        )}</ul>
      )}
      {categoryPreviews[service.id] && <details className="sc-planned">
        <summary>{categoryPreviews[service.id][0]}</summary><p>{categoryPreviews[service.id][1]}</p>
      </details>}
      {service.preview && <a className="mk-link" href={`/services/${service.slug}`}>Explore preview →</a>}
      {available && <a className="button sc-card-cta" href={`/services/${service.slug}`}>View service <span aria-hidden="true">→</span></a>}
      {!available && service.status !== 'coming-soon' && <p className="sc-unavailable">The preview isn’t open right now.</p>}
    </div>
  </article>
}

export function ServiceCatalog({
  id = 'services',
  title,
  description,
} = {}) {
  const cards = <div className="sc-cards" data-mk-reveal>
    {services.map(service => <ServiceCard key={service.id} service={service} />)}
  </div>
  if (!title) return cards

  return <section className="mk-section sc-catalog" id={id} tabIndex={-1} aria-labelledby={`${id}-title`}>
    <div className="mk-container">
      <div className="sc-catalog-heading">
        <div>
          <p className="mk-eyebrow">The workspace</p>
          <h2 id={`${id}-title`}>{title}</h2>
        </div>
        {description && <p>{description}</p>}
      </div>
      {cards}
    </div>
  </section>
}

export function ResumeReview({ headingId, headingLevel = 'h2' }) {
  const Heading = headingLevel
  return <div className="sc-review" aria-labelledby={headingId} role="group">
    <div className="sc-review-bar">
      <span><Icon name="document" /> Experience · Bullet review</span>
      <span className="sc-example">Illustrative example</span>
    </div>
    <div className="sc-review-body">
      <Heading className="sc-review-title" id={headingId}>Review the wording before you save.</Heading>
      <dl>
        <div className="sc-review-original">
          <dt>Original</dt>
          <dd>I developed SQL reports in order to track weekly service requests.</dd>
        </div>
        <div className="sc-review-proposed">
          <dt>Proposed</dt>
          <dd>Developed SQL reports to track weekly service requests.</dd>
        </div>
        <div className="sc-review-reason">
          <dt><Icon name="check" /> Why it changed</dt>
          <dd>Removes filler while keeping the tool, task, and purpose from the original.</dd>
        </div>
      </dl>
    </div>
  </div>
}

export function FeaturedResume({ id = 'featured-resume' } = {}) {
  const service = services.find(entry => entry.id === 'resume-enhancer')
  if (!service || !enabled(service)) return null

  return <section className="mk-section sc-feature" id={id} aria-labelledby={`${id}-title`}>
    <div className="mk-container">
      <div className="sc-feature-layout" data-mk-reveal>
        <div className="sc-feature-copy mk-heading">
          <p className="mk-eyebrow"><Icon name="spark" /> Featured service</p>
          <h2 id={`${id}-title`}>A sharper resume, still yours.</h2>
          <p>Resume Enhancer compares your experience to a target role. Review the evidence behind each suggested change and decide what belongs in your next version.</p>
          <a className="mk-link sc-feature-link" href={`/services/${service.slug}`}>Explore Resume Enhancer <span aria-hidden="true">→</span></a>
        </div>
        <ResumeReview headingId={`${id}-review`} headingLevel="h3" />
      </div>
    </div>
  </section>
}
