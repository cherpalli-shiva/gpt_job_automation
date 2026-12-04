import { pageMetadata } from '../../lib/public-metadata'
import { ServiceCatalog } from '../components/marketing/service-catalog'

export const metadata = pageMetadata('/services', 'Services',
  'Explore the ApplyRix service catalog: Resume Enhancer, Job Application Automation, and Email Automation.')

export default function ServicesPage() {
  return <main className="marketing sc-services-page" id="main-content" tabIndex={-1}>
    <header className="sc-page-intro">
      <div className="mk-container">
        <p className="mk-eyebrow">ApplyRix services</p>
        <h1>Tools for your job search.</h1>
        <p>Tailor a resume, prepare for the next opportunity, and see what’s coming to the ApplyRix workspace.</p>
      </div>
    </header>
    <ServiceCatalog title="Find the right tool"
      description="Check each service’s status to see what’s ready to try and what’s planned." />
  </main>
}
