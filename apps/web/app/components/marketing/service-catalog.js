import { enabled, productStatus, servicePath, services } from '../../../lib/services'
import Icon from '../site-icon'
import './service-catalog.css'

function ServiceIcon({ name }) {
  if (name !== 'mail') return <Icon name={name} />
  return <svg className="site-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M3 5h18v14H3z M3 6l9 7 9-7" />
  </svg>
}

export function ServiceCatalog({
  id = 'services',
  title,
  description,
} = {}) {
  const cards = <ul className="sc-cards" aria-label="ApplyRix products" role="list" data-mk-reveal>
    {services.map(service => {
      const available = enabled(service)
      const action = available ? 'Explore' : 'Preview'
      return <li className="sc-card" key={service.id} data-available={available} data-mk-stagger>
        <div className="sc-card-content">
          <div className="sc-card-meta">
            <span className="sc-service-icon"><ServiceIcon name={service.icon} /></span>
            <span className="sc-status">{productStatus(service, available)}</span>
          </div>
          <h3>{service.name}</h3>
          <p className="sc-card-description">{service.description}</p>
          <a className={`sc-card-cta ${available ? 'button' : 'mk-link'}`} href={servicePath(service)}
            aria-label={`${action} ${service.name}`}>
            {action} <span aria-hidden="true">→</span>
          </a>
        </div>
      </li>
    })}
  </ul>
  if (!title) return cards

  return <section className="mk-section sc-catalog" id={id} tabIndex={-1} aria-labelledby={`${id}-title`}>
    <div className="mk-container">
      <div className="sc-catalog-heading">
        <div>
          <p className="mk-eyebrow">Product directory</p>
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
