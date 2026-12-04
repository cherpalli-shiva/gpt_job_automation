import { enabled } from '../../lib/services'
import { MarketingBand, MarketingHeading } from '../components/marketing/marketing-frame'
import Motion from '../components/marketing/motion'
import { BulletDemo, HeroDemo, ProductTour, ProjectsDemo, ScoreDemo } from '../components/marketing/product-demos'
import { ProductBreadcrumb, ProductLabel } from './product-frame'

const chapters = [
  ['before-after', 'Wording review'], ['alignment-demo', 'Evidence & score'],
  ['independent-projects', 'Projects & versions'], ['product-tour', 'Walkthrough & exports'],
]

export default function ResumeProduct({ service }) {
  const workspace = enabled(service)
  return <main className="marketing sc-service-page" id="main-content" tabIndex={-1}>
    <header className="sc-product-hero">
      <div className="mk-container">
        <ProductBreadcrumb service={service} />
        <div className="sc-product-grid">
          <div className="sc-product-copy">
            <ProductLabel service={service} />
            <h1>Resume Enhancer</h1>
            <p><strong>One role. Your experience, in focus.</strong> Compare a resume with a job description, check the evidence behind each edit and save a version you can stand behind.</p>
            <div className="mk-actions sc-product-actions">
              <a className="button" href="/demo">Try the sample demo <span aria-hidden="true">→</span></a>
              {workspace && <a className="mk-button-secondary" href={service.route}>Open workspace <span aria-hidden="true">↗</span></a>}
            </div>
            <p className="sc-product-note">{workspace
              ? 'The demo uses fictional content. Saving your own files requires a configured, signed-in workspace.'
              : 'The public demo is open. The signed-in workspace is disabled here.'}</p>
          </div>
          <HeroDemo />
        </div>
      </div>
    </header>
    <nav className="sc-section-links" aria-label="On this product page">
      <div className="mk-container">
        {chapters.map(([id, label]) => <a href={`#${id}`} key={id}>{label}</a>)}
      </div>
    </nav>
    <Motion>
      <section id="before-after" className="mk-section mk-section--white" aria-labelledby="wording-title">
        <div className="mk-container sc-split" data-mk-reveal>
          <MarketingHeading label="01 / Wording review" id="wording-title"
            title="Make the work visible."
            description="This sample bullet starts with a vague responsibility. Switch to the proposed version to see the tool, the metrics and the result supported by the candidate’s notes." />
          <BulletDemo />
        </div>
      </section>
      <MarketingBand id="alignment-demo" label="02 / Evidence & score" title="What can the resume actually support?"
        description="Read the sample evidence, then include the confirmed notes. Compare the skills, responsibilities and suggested edits behind the change in score." tone="tint">
        <ScoreDemo />
      </MarketingBand>
      <section id="independent-projects" className="mk-section mk-section--white" aria-labelledby="projects-title">
        <div className="mk-container sc-split" data-mk-reveal>
          <div>
            <MarketingHeading id="projects-title" label="03 / Projects & versions" title="One source. Separate role projects."
              description="Choose a role in the sample to see how its focus changes. In Studio, each project starts from a saved resume version." />
            <div id="version-history" className="sc-history">
              <h3>Version history</h3>
              <ol>
                <li><strong>Original file.</strong> Import a text-readable PDF or DOCX up to 5 MiB. Keep the upload separate from edits.</li>
                <li><strong>Reviewed resume.</strong> Correct the extracted sections and save. Restoring an older Studio version creates a new one.</li>
                <li><strong>Tailored project.</strong> Review changes for the target role. Each saved project version has its own PDF and DOCX exports.</li>
              </ol>
            </div>
          </div>
          <ProjectsDemo />
        </div>
      </section>
      <MarketingBand id="product-tour" label="04 / Walkthrough & exports" title="Take a version from input to export."
        description="Follow Alex’s fictional resume through the full workflow, or skip to Export to download the tailored sample as PDF or DOCX." tone="mint">
        <ProductTour />
        <p className="sc-afterword">Working with your own file? <a className="mk-link" href="/help#exports">Read the export guide</a>.</p>
      </MarketingBand>
    </Motion>
  </main>
}
