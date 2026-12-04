import Icon from './components/site-icon'
import { pageMetadata } from '../lib/public-metadata'
import { MarketingBand } from './components/marketing/marketing-frame'
import { CareerPreview } from './components/marketing/career-preview'
import { ServiceCatalog } from './components/marketing/service-catalog'
import './homepage.css'

export const metadata = pageMetadata('/', 'Your job search workspace', 'Discover, match, tailor, review, apply and track your opportunities with ApplyRix.')

export default function Home() {
  return <main className="marketing" id="main-content" tabIndex={-1}>
    <section className="mk-hero" aria-labelledby="home-headline">
      <div className="mk-container mk-hero-grid">
        <div className="mk-hero-copy">
          <p className="mk-eyebrow">Your entire job search. One intelligent workspace.</p>
          <h1 id="home-headline">Your next move<br className="mk-hero-break" />{' '}starts with <span>clarity.</span></h1>
          <p className="mk-hero-lead">Find promising roles, understand your fit and prepare each application. Keep the resume, recruiter conversation and next step with the opportunity.</p>
          <div className="mk-actions">
            <a className="button" href="#services">Explore ApplyRix <Icon name="outward" /></a>
            <a className="mk-button-secondary" href="/product-tour">Take the product tour <span aria-hidden="true">→</span></a>
          </div>
          <p className="mk-hero-note">Explore the workflow with a fictional candidate and role.</p>
        </div>
        <div className="mk-hero-product"><CareerPreview /></div>
      </div>
    </section>
    <ServiceCatalog title="Your job search, from discovery to follow-up." description="Explore the workspace and see which tools are available today." />
    <MarketingBand id="candidates" title="Where are you in your search?" tone="tint">
      <div className="platform-use"><article><h3>Exploring a career change</h3><p>Compare transferable experience with a target role before investing time in an application.</p></article>
        <article><h3>Preparing to apply</h3><p>Review the language in a tailored resume and keep a separate version for each employer.</p></article>
        <article><h3>Managing interviews</h3><p>Explore how a tracker can keep upcoming conversations and follow-ups visible.</p></article></div>
    </MarketingBand>
    <MarketingBand id="availability" title="Availability and pricing">
      <p>Try the public samples for free. Resume Enhancer uses a configured account workspace. The other services are planned. Paid plans and prices have yet to be announced.</p>
      <a className="mk-link" href="/pricing">View pricing information →</a>
    </MarketingBand>
    <MarketingBand id="faq" title="Common questions" tone="mint">
      <details><summary>Which tools can I use today?</summary><p>Resume Enhancer supports reviewing a resume, tailoring it to a role and exporting an approved version. Discovery, matching, automation, tracking and recruiter communication are planned.</p></details>
      <details><summary>Who approves an application?</summary><p>You review the resume and answers. The automation preview shows where a supported integration would ask for your approval.</p></details>
      <details><summary>Can I explore without uploading a resume?</summary><p>Yes. The public previews use fictional roles and candidate records.</p></details>
    </MarketingBand>
    <MarketingBand id="start" title="Pick your next step."><a className="button" href="/services">Explore the service catalog →</a></MarketingBand>
  </main>
}
