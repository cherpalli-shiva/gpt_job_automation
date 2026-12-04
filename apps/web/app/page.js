import { pageMetadata } from '../lib/public-metadata'
import { ConversionSection, FAQSection, FeatureShowcases, PricingSection, WorkflowSection } from './components/marketing/content-sections'
import { Audiences, ComingNext, TrustStrip } from './components/marketing/home-story'
import { MarketingBand } from './components/marketing/marketing-frame'
import Motion from './components/marketing/motion'
import { BulletDemo, HeroDemo, ProductTour, ProjectsDemo, ScoreDemo } from './components/marketing/product-demos'
import { FeaturedResume, ServiceCatalog } from './components/marketing/service-catalog'
import './homepage.css'

export const metadata = pageMetadata('/', 'Tailor your resume with clarity', 'Compare your resume to a target job, review evidence-grounded improvements, and export a version you approve. Explore ApplyRix Resume Enhancer with a sample.')

export default function Home() {
  return <main className="marketing" id="main-content" tabIndex={-1}>
    <section className="mk-hero" aria-labelledby="home-headline">
      <div className="mk-container mk-hero-grid">
        <div className="mk-hero-copy">
          <p className="mk-eyebrow">Your career, uncomplicated</p>
          <h1 id="home-headline">Your next move<br className="mk-hero-break" />{' '}starts with <span>clarity.</span></h1>
          <p className="mk-hero-lead">See how your resume lines up with a specific job. Improve the wording where your experience supports it, then export a version you’re ready to share.</p>
          <div className="mk-actions">
            <a className="button" href="#services">Explore ApplyRix <span aria-hidden="true">↗</span></a>
            <a className="mk-button-secondary" href="/product-tour">Take the product tour <span aria-hidden="true">→</span></a>
          </div>
          <p className="mk-hero-note">Try the sample demo without an account or an upload.</p>
        </div>
        <div className="mk-hero-product"><HeroDemo /></div>
      </div>
    </section>
    <TrustStrip />
    <Motion>
      <section id="services" className="mk-section" tabIndex={-1} aria-labelledby="home-services-title">
        <div className="mk-container" data-mk-reveal>
          <header className="mk-heading">
            <p className="mk-eyebrow">The platform</p>
            <h2 id="home-services-title">One platform. Multiple possibilities.</h2>
            <p>Start with a more considered resume. See what else we’re working toward.</p>
          </header>
          <ServiceCatalog />
        </div>
      </section>
      <FeaturedResume />
      <MarketingBand id="before-after" label="See the difference" title="A stronger bullet, backed by the same facts."
        description="Switch between versions to see exactly what changed and why the wording is more useful." tone="mint">
        <BulletDemo />
      </MarketingBand>
      <MarketingBand id="alignment-demo" label="Alignment dashboard" title="Know what fits. Know what needs a closer look."
        description="A single number isn’t the whole story. Explore the evidence, skills, and responsibilities behind this sample result.">
        <ScoreDemo />
      </MarketingBand>
      <WorkflowSection />
      <FeatureShowcases />
      <MarketingBand id="independent-projects" label="Independent projects" title="One resume, multiple opportunities."
        description="Use a saved resume as the starting point for different roles. Each project keeps its own target, decisions, and exports. The original stays unchanged." tone="mint">
        <ProjectsDemo />
      </MarketingBand>
      <Audiences />
      <MarketingBand id="product-tour" label="Interactive walkthrough" title="Take it for a test drive."
        description="Follow a fictional analyst from import to export. The tour never asks you to provide a document." tone="tint">
        <ProductTour />
        <p><a className="mk-link" href="/demo">Open the standalone demo <span aria-hidden="true">→</span></a></p>
      </MarketingBand>
      <PricingSection />
      <ComingNext />
      <FAQSection />
      <ConversionSection />
    </Motion>
  </main>
}
