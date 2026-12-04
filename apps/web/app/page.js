import { pageMetadata } from '../lib/public-metadata'
import { ConversionSection, PricingSection } from './components/marketing/content-sections'
import PlatformFAQ from './components/marketing/platform-faq'
import { Audiences, ComingNext, TrustStrip } from './components/marketing/home-story'
import { MarketingBand } from './components/marketing/marketing-frame'
import Motion from './components/marketing/motion'
import { PlatformDashboard, PlatformTour, PlatformWorkflow } from './components/marketing/platform-overview'
import { AutomationPreview, DiscoveryPreview, RecruiterPreview, TrackerPreview } from './components/marketing/platform-previews'
import { FeaturedResume, ServiceCatalog } from './components/marketing/service-catalog'
import './homepage.css'
import './components/marketing/platform-overview.css'
import './components/marketing/platform-previews.css'

export const metadata = pageMetadata('/', 'Your entire job search. One intelligent workspace.', 'ApplyRix connects job discovery, matching, resume tailoring, application prep and tracking. Resume Enhancer is available today; explore the platform tour and sample demos.')

export default function Home() {
  return <main className="marketing" id="main-content" tabIndex={-1}>
    <section className="mk-hero" aria-labelledby="home-headline">
      <div className="mk-container mk-hero-grid">
        <div className="mk-hero-copy">
          <p className="mk-eyebrow">Your entire job search. One intelligent workspace.</p>
          <h1 id="home-headline">Your next move<br className="mk-hero-break" />{' '}starts with <span>clarity.</span></h1>
          <p className="mk-hero-lead">Discover relevant opportunities, tailor your resume, streamline job applications and track your entire job search in one intelligent workspace.</p>
          <div className="mk-actions">
            <a className="button" href="#services">Explore ApplyRix</a>
            <a className="mk-button-secondary" href="/product-tour">Take the product tour <span aria-hidden="true">→</span></a>
          </div>
          <p className="mk-hero-note">Resume Enhancer is available today.</p>
        </div>
        <div className="mk-hero-product"><PlatformDashboard /></div>
      </div>
    </section>
    <TrustStrip />
    <Motion>
      <section id="services" className="mk-section" tabIndex={-1} aria-labelledby="home-services-title">
        <div className="mk-container" data-mk-reveal>
          <header className="mk-heading">
            <p className="mk-eyebrow">The complete ecosystem</p>
            <h2 id="home-services-title">Six products. One workspace.</h2>
            <p>Discovery, matching, tailoring, applications and follow-up now live together. Products marked “Planned” are interactive previews, not live services.</p>
          </header>
          <ServiceCatalog />
        </div>
      </section>
      <PlatformWorkflow />
      <MarketingBand id="discovery-matching" label="Job Discovery & Matching" title="Find it. Check the fit."
        description="Search fictional listings, save a role, and see how it stacks up against sample skills, experience and preferences. Preview data only.">
        <DiscoveryPreview />
      </MarketingBand>
      <FeaturedResume />
      <MarketingBand id="automation" label="Job Application Automation · Planned" title="Prepare it. Review it. Send it with confidence."
        description="Walk a planned eight-step workflow where you always review the packet before any supported submission.">
        <AutomationPreview />
      </MarketingBand>
      <MarketingBand id="tracker" label="Application Tracker · Planned" title="Keep every application moving."
        description="Move a fictional application through Saved, Preparing, Ready to Apply, Applied, Interview, Offer and closed stages.">
        <TrackerPreview />
      </MarketingBand>
      <MarketingBand id="platform-tour" label="Unified workspace" title="One flow, start to finish."
        description="Follow a fictional application from discovery to tracking, or open the detailed Resume Enhancer walkthrough.">
        <PlatformTour />
      </MarketingBand>
      <MarketingBand id="recruiter" label="Recruiter Communication Assistant · Planned" title="Reply in context."
        description="Preview how recruiter threads, suggested drafts and follow-up reminders could stay tied to an application.">
        <RecruiterPreview />
      </MarketingBand>
      <Audiences />
      <PricingSection />
      <ComingNext />
      <PlatformFAQ />
      <ConversionSection eyebrow="Start today" heading="Your entire job search starts here." intro="Explore Resume Enhancer today. See the full platform in the tour." actions={[{href:'/services/resume-enhancer',label:'Try Resume Enhancer'},{href:'/demo',label:'Explore the demo'}]} />
    </Motion>
  </main>
}
