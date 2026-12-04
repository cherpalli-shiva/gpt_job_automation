import { notFound } from 'next/navigation'
import { links, publicPages } from '../../lib/marketing-content'
import { pageMetadata } from '../../lib/public-metadata'
import { ConversionSection, FeatureShowcases, MarketingPage } from '../components/marketing/content-sections'
import { MarketingBand, MarketingHeading } from '../components/marketing/marketing-frame'
import Motion from '../components/marketing/motion'
import { PlatformWorkflow, TourLibrary } from '../components/marketing/platform-overview'
import { ProductTour as ResumeTour } from '../components/marketing/product-demos'
import { ServiceCatalog } from '../components/marketing/service-catalog'

export const dynamicParams = false

const platformPages = {
  features: {
    title: 'Platform Features',
    description: 'Explore the ApplyRix tools for finding a role, matching your experience, preparing an application, and keeping track of the next conversation.',
    eyebrow: 'Platform features',
    heading: 'The tools behind an application.',
    intro: 'Find the right role, decide what to send, and keep track of the conversation. Explore each part of the platform and see which tools have a workspace today.',
    actions: [{ href: '#products', label: 'Browse the tools' }, links.tour],
  },
  'how-it-works': {
    title: 'How ApplyRix Works',
    description: 'Follow the ApplyRix application workflow through discovery, matching, resume enhancement, review, application and tracking.',
    eyebrow: 'How it works',
    heading: 'Follow a role from shortlist to follow-up.',
    intro: 'A saved job is just the start. See how the role, the resume you choose, and the next conversation fit into one application workflow.',
    actions: [{ href: '#workflow', label: 'See the six stages' }, links.tour],
  },
  'product-tour': {
    title: 'Platform and Resume Enhancer Product Tours',
    description: 'Walk a fictional application through the ApplyRix platform, or explore the detailed Resume Enhancer walkthrough from import to export.',
    eyebrow: 'Product tour',
    heading: 'Step inside the application workspace.',
    intro: 'Follow one role through the platform, or look more closely at how to tailor a resume. Both demonstrations use fictional records; no account or upload is needed.',
    actions: [{ href: '#tour', label: 'Choose a walkthrough' }],
  },
}

function lookupPage(slug) {
  if (!Object.hasOwn(publicPages, slug)) notFound()
  return platformPages[slug] ?? publicPages[slug]
}

export function generateStaticParams() {
  return Object.keys(publicPages).map(information => ({ information }))
}

export async function generateMetadata({ params }) {
  const { information } = await params
  const { title, description, noindex } = lookupPage(information)
  return pageMetadata(`/${information}`, title, description, { noindex })
}

function PlatformContent({ slug }) {
  switch (slug) {
    case 'product-tour':
      return <>
        <MarketingBand id="tour" label="Interactive demonstrations" title="Choose your walkthrough.">
          <TourLibrary><ResumeTour /></TourLibrary>
        </MarketingBand>
        <ConversionSection eyebrow="Practice with the evidence" heading="What changes when the evidence changes?"
          intro="Try the Resume Enhancer demo to compare job alignment with and without Alex’s confirmed notes."
          actions={[links.demo, links.workflow]} />
      </>
    case 'how-it-works':
      return <>
        <PlatformWorkflow heading="Six stages of an application."
          intro="Each stage answers a different question: where to apply, what fits, what to send, and what happens next." />
        <ConversionSection eyebrow="Put it into practice" heading="Work through a sample application."
          intro="Check the fit, review the wording and record a fictional submission. The tour shows the full workflow, including planned tools."
          actions={[links.tour, { href: '/services', label: 'See product availability' }]} />
      </>
    case 'features':
      return <>
        <ServiceCatalog id="products" title="Explore the product directory."
          description="Open a product for its capabilities, sample workflow and availability." />
        <FeatureShowcases eyebrow="Inside Resume Enhancer" heading="A closer look at the resume workspace." />
        <ConversionSection eyebrow="Explore the platform" heading="See the tools in sequence."
          intro="Follow a fictional role from discovery to the next interview." actions={[links.tour, links.workflow]} />
      </>
  }
}

export default async function Information({ params }) {
  const { information } = await params
  const page = lookupPage(information)
  if (!Object.hasOwn(platformPages, information)) return <MarketingPage slug={information} page={page} />
  return <main className="marketing mc-page" id="main-content" tabIndex={-1}>
    <Motion>
      <div className="mk-section mc-hero" data-page={information}>
        <div className="mk-container mc-hero-layout">
          <div className="mc-hero-copy">
            <MarketingHeading label={page.eyebrow} title={page.heading} description={page.intro} level="h1" />
            <div className="mk-actions">{page.actions.map(({ href, label }, index) =>
              <a key={href} href={href} className={index === 0 ? 'button' : 'mk-button-secondary'}>{label} <span aria-hidden="true">→</span></a>)}</div>
          </div>
        </div>
      </div>
      <PlatformContent slug={information} />
    </Motion>
  </main>
}
