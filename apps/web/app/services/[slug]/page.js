import { notFound } from 'next/navigation'
import { pageMetadata } from '../../../lib/public-metadata'
import { enabled, productStatus, services } from '../../../lib/services'
import { AutomationPreview, DiscoveryPreview, RecruiterPreview, TrackerPreview } from '../../components/marketing/platform-previews'
import { PlatformTour } from '../../components/marketing/platform-overview'
import ResumeProduct from '../resume-product'
import { ProductBreadcrumb, ProductLabel } from '../product-frame'
import '../../components/marketing/platform-previews.css'
import '../../components/marketing/platform-overview.css'

const guides = {
  'job-discovery': { headline: 'Find a role worth a closer look.', preview: <DiscoveryPreview />, steps: ['Search by title, company and keyword.', 'Filter by location and Remote / Hybrid / On-site.', 'Save a role and view it in full.', 'Open the match analysis.'] },
  'job-matching': { headline: 'See the fit behind a title.', preview: <DiscoveryPreview />, steps: ['Open a saved job.', 'Compare skills, experience and preferences.', 'Read the gaps.', 'Pick the recommended resume version.'] },
  'job-application-automation': { headline: 'Prepare it. Review it.', preview: <AutomationPreview />, steps: ['Choose a discovered job and resume.', 'Request a tailored version.', 'Review truthful answers.', 'Approve a supported submission.', 'Save the result in Tracker.'] },
  'application-tracker': { headline: 'Every application, one board.', preview: <TrackerPreview />, steps: ['Move a record to Saved or Preparing.', 'Track Applied → Interview → Offer.', 'Close in Rejected or Withdrawn with history.'] },
  'recruiter-communication-assistant': { headline: 'Reply with the thread in view.', preview: <RecruiterPreview />, steps: ['Classify messages by job and stage.', 'Draft a reply in your words.', 'Set a follow-up reminder.'] },
}

function getService(slug) {
  const service = services.find(entry => entry.slug === slug || entry.aliases?.includes(slug))
  if (!service) notFound()
  return service
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const service = getService(slug)
  return pageMetadata(`/services/${service.slug}`, service.name, service.description)
}

export default async function Service({ params }) {
  const { slug } = await params
  const service = getService(slug)
  if (service.id === 'resume-enhancer') return <ResumeProduct service={service} />
  const guide = guides[service.id]
  const workspace = enabled(service)
  return <main className="marketing sc-service-page" id="main-content" tabIndex={-1}>
    <header className="sc-product-hero">
      <div className="mk-container">
        <ProductBreadcrumb service={service} />
        <div className="sc-product-grid">
          <div className="sc-product-copy">
            <ProductLabel service={service} />
            <h1>{guide.headline}</h1>
            <p>{service.description} This page is a guided preview with fictional data.</p>
            <div className="mk-actions sc-product-actions">
              <a className="button" href="/product-tour">Take the platform tour →</a>
              {workspace ? <a className="mk-button-secondary" href={service.route}>Open workspace</a> : <a className="mk-button-secondary" href="/demo">Try the sample demo</a>}
            </div>
            <p className="sc-product-note">{productStatus(service)} · {workspace ? 'Workspace available when accounts are configured.' : 'Not yet available as a live service.'}</p>
          </div>
        </div>
      </div>
    </header>
    <section className="mk-section" aria-labelledby="preview-title">
      <div className="mk-container">
        <div className="mk-heading"><p className="mk-eyebrow">Interactive preview</p><h2 id="preview-title">Try the workflow with sample data.</h2><p>Nothing here connects to an employer, submits an application, or sends a message.</p></div>
        {guide.preview}
        <ol className="sc-stage-list">
          {guide.steps.map((step, i) => <li key={step}><p><strong>Step {i + 1}:</strong> {step}</p></li>)}
        </ol>
      </div>
    </section>
    <section className="mk-section mk-section--white" aria-labelledby="tour-title">
      <div className="mk-container">
        <div className="mk-heading"><p className="mk-eyebrow">End to end</p><h2 id="tour-title">See it in the full journey.</h2></div>
        <PlatformTour />
      </div>
    </section>
  </main>
}
