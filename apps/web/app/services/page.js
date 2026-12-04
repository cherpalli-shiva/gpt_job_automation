import { pageMetadata } from '../../lib/public-metadata'
import { ServiceCatalog } from '../components/marketing/service-catalog'

export const metadata = pageMetadata('/services', 'Job search products',
  'Explore six ApplyRix products, from discovering roles and tailoring a resume to tracking applications and preparing recruiter replies. See what is planned and what works today.')

export default function ServicesPage() {
  return <main className="marketing sc-services-page" id="main-content" tabIndex={-1}>
    <header className="sc-page-intro">
      <div className="mk-container">
        <p className="mk-eyebrow">The ApplyRix platform</p>
        <h1>One job search.<br /><span>Six connected products.</span></h1>
        <p>Start at the decision in front of you. Each product page has a hands-on example you can explore without an account.</p>
      </div>
    </header>
    <ServiceCatalog title="Choose your starting point."
      description="Resume Enhancer has a working demo. The five planned products use fictional scenarios to show how each workflow could work." />
  </main>
}
