import { notFound } from 'next/navigation'
import { pageMetadata } from '../../../lib/public-metadata'
import { enabled, services } from '../../../lib/services'
import { ResumeReview } from '../../components/marketing/service-catalog'
import { MarketingBand } from '../../components/marketing/marketing-frame'
import { BulletDemo, ProductTour, ProjectsDemo, ScoreDemo } from '../../components/marketing/product-demos'
import { AutomationPreview, TrackerPreview } from '../../components/marketing/career-preview'
import '../../homepage.css'
import Icon from '../../components/site-icon'

const stages = [
  {
    icon: 'upload',
    title: 'Import and review',
    description: 'Bring in a text-readable PDF or DOCX up to 5 MiB. Check the extraction against your original, then edit or reorder sections if needed.',
  },
  {
    icon: 'search',
    title: 'Compare and tailor',
    description: 'Add a target role and paste its job description. Review matches and gaps alongside your evidence, then accept or reject suggested edits.',
  },
  {
    icon: 'document',
    title: 'Save and export',
    description: 'Save a tailored version for that role and export it as PDF or DOCX. Your original stays separate and unchanged.',
  },
]

function getService(slug) {
  const service = services.find(entry => entry.slug === slug)
  if (!service || (!enabled(service) && !service.preview)) notFound()
  return service
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const service = getService(slug)
  return pageMetadata(`/services/${service.slug}`, service.name, service.description)
}

function ResumeEnhancerPage({ service }) {
  return <main className="marketing sc-service-page" id="main-content" tabIndex={-1}>
    <header className="sc-product-hero">
      <div className="mk-container">
        <nav className="sc-breadcrumb" aria-label="Breadcrumb">
          <a href="/services">All services</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{service.name}</span>
        </nav>
        <div className="sc-product-grid">
          <div className="sc-product-copy">
            <p className="mk-eyebrow"><Icon name="document" /> {service.name} <span className="sc-status">Preview</span></p>
            <h1>Make your experience stand out. <span>Truthfully.</span></h1>
            <p>Tailor your resume to a specific role. See how each suggested edit connects to your experience, and choose what makes it into your next version.</p>
            <div className="mk-actions sc-product-actions">
              <a className="button" href={service.route}>Open workspace <span aria-hidden="true">↗</span></a>
              <a className="mk-button-secondary" href="/demo">Try the sample demo</a>
            </div>
            <p className="sc-product-note"><Icon name="shield" /> Your original stays unchanged.</p>
          </div>
          <ResumeReview headingId="resume-example-title" />
        </div>
      </div>
    </header>

    <section className="mk-section sc-stages" aria-labelledby="resume-stages-title">
      <div className="mk-container">
        <div className="mk-heading">
          <p className="mk-eyebrow">From upload to export</p>
          <h2 id="resume-stages-title">One resume. Three clear steps.</h2>
        </div>
        <ol className="sc-stage-list">
          {stages.map(({ icon, title, description }, index) => <li key={title}>
            <div className="sc-stage-meta">
              <span className="sc-service-icon"><Icon name={icon} /></span>
              <span aria-hidden="true">0{index + 1}</span>
            </div>
            <h3>{title}</h3>
            <p>{description}</p>
          </li>)}
        </ol>
        <p><a className="mk-link" href="/how-it-works">See the complete workflow <span aria-hidden="true">→</span></a></p>
      </div>
    </section>

      <MarketingBand id="before-after" label="See the difference" title="A stronger bullet, backed by the same facts."
        description="Switch between versions to see exactly what changed and why the wording is more useful." tone="mint">
        <BulletDemo />
      </MarketingBand>
      <MarketingBand id="alignment-demo" label="Alignment dashboard" title="Know what fits. Know what needs a closer look."
        description="A single number isn’t the whole story. Explore the evidence, skills, and responsibilities behind this sample result.">
        <ScoreDemo />
      </MarketingBand>


      <MarketingBand id="independent-projects" label="Independent projects" title="One resume, multiple opportunities."
        description="Use a saved resume as the starting point for different roles. Each project keeps its own target, decisions, and exports. The original stays unchanged." tone="mint">
        <ProjectsDemo />
      </MarketingBand>

      <MarketingBand id="product-tour" label="Interactive walkthrough" title="Take it for a test drive."
        description="Follow a fictional analyst from import to export. The tour never asks you to provide a document." tone="tint">
        <ProductTour />
        <p><a className="mk-link" href="/demo">Open the standalone demo <span aria-hidden="true">→</span></a></p>
      </MarketingBand>
    <p className="mk-container"><a href="/product-tour">Take the product tour</a></p>
    <section className="mk-section sc-service-next" aria-labelledby="resume-next-title">
      <div className="mk-container sc-next-layout">
        <div className="mk-heading">
          <p className="mk-eyebrow">A draft you control</p>
          <h2 id="resume-next-title">Start with the resume you have.</h2>
          <p>Role alignment helps you review your resume. It doesn’t predict how an ATS or employer will evaluate it.</p>
        </div>
        <a className="button" href={service.route}>Start in Resume Studio <span aria-hidden="true">↗</span></a>
      </div>
    </section>
  </main>
}

export default async function Service({ params }) {
  const { slug } = await params
  const service = getService(slug)
  if (service.id === 'resume-enhancer') return <ResumeEnhancerPage service={service} />

  return <main className="marketing" id="main-content" tabIndex={-1}>
    <section className="mk-section"><div className="mk-container"><a className="mk-link" href="/services">← All services</a>
      <header className="mk-heading"><p className="mk-eyebrow">Planned service · Interactive preview</p>
        <h1>{service.name}</h1><p>{service.description}</p>
        <p>{service.id === 'application-tracker' ? 'Move the fictional applications between stages. Changes last until you leave the page.' :
          'Walk through a fictional application. This preview sends no applications or messages to employers.'}</p>
      </header>
      {service.id === 'application-tracker' ? <TrackerPreview /> : <AutomationPreview />}
    </div></section>
  </main>
}
