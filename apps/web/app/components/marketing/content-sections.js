import {
  faqGroups, featureShowcases, featuredFAQs, helpTopics, links, publicPages, resumeChecklist, workflowSteps,
} from '../../../lib/marketing-content'
import Icon from '../site-icon'
import Motion from './motion'
import { ProductTour, ScoreDemo, BulletDemo } from './product-demos'
import './content-sections.css'

function Actions({ links: actions }) {
  if (!actions?.length) return null
  return <div className="mk-actions">
    {actions.map(({ href, label }, index) => <a key={href} href={href}
      className={index === 0 ? 'button' : 'mk-button-secondary'}>
      {label}{index === 0 && <span aria-hidden="true">→</span>}
    </a>)}
  </div>
}

function InlineLink({ link }) {
  return <a className="mk-link mc-inline-link" href={link.href}>{link.label} <span aria-hidden="true">→</span></a>
}

function Heading({ heading, intro, eyebrow, id, as: Tag = 'h2' }) {
  return <div className="mk-heading">
    {eyebrow && <p className="mk-eyebrow">{eyebrow}</p>}
    <Tag id={id}>{heading}</Tag>
    {intro && <p>{intro}</p>}
  </div>
}

function Badge({ children, tone = 'blue' }) {
  return <span className="mc-badge" data-tone={tone}>{children}</span>
}

function IconTile({ name }) {
  return <span className="mc-icon"><Icon name={name} /></span>
}

export function WorkflowSection({
  heading = 'Your resume, tailored in four steps.',
  intro = 'Start with a saved version, decide which evidence matters for the role, and keep a copy of the changes you approve.',
  eyebrow = 'How it works',
  id = 'workflow',
  detailed = false,
  actions = [links.workflow],
} = {}) {
  return <section className="mk-section mc-workflow" id={id}>
    <div className="mk-container">
      <Heading heading={heading} intro={intro} eyebrow={eyebrow} />
      <ol className="mc-steps" role="list" data-mk-reveal>
        {workflowSteps.map(({ icon, label, title, description, detail }, index) => <li key={label} data-mk-stagger>
          <div className="mc-step-top">
            <IconTile name={icon} />
            <span className="mc-step-num" aria-hidden="true">{`0${index + 1}`}</span>
          </div>
          <p className="mc-card-label">{label}</p>
          <h3>{title}</h3>
          <p>{description}</p>
          {detailed && <p className="mc-step-detail">{detail}</p>}
        </li>)}
      </ol>
      <Actions links={actions} />
    </div>
  </section>
}

function SourceVisual() {
  return <figure className="mc-visual mc-visual-source">
    <figcaption className="mc-card-label">Example · Version history</figcaption>
    <div className="mc-document-stack">
      <div className="mc-document-row">
        <IconTile name="document" />
        <div><strong>Original resume.pdf</strong><small>Source file · Kept separately</small></div>
      </div>
      <div className="mc-document-row">
        <IconTile name="document" />
        <div><strong>Resume Studio</strong><small>Reviewed sections · Saved version</small></div>
      </div>
      <div className="mc-document-row">
        <IconTile name="document" />
        <div><strong>Operations analyst</strong><small>Tailoring project · Own version history</small></div>
      </div>
    </div>
  </figure>
}

function AlignmentVisual() {
  return <figure className="mc-visual mc-visual-alignment">
    <figcaption className="mc-card-label">Example · Operations analyst</figcaption>
    <dl className="mc-match-list">
      <div><dt>SQL reporting</dt><dd><Badge tone="teal">Direct</Badge></dd></div>
      <div><dt>Dashboard ownership</dt><dd><Badge>Partial</Badge></dd></div>
      <div><dt>Tableau certification</dt><dd><Badge tone="neutral">No evidence</Badge></dd></div>
    </dl>
    <p className="mc-evidence-excerpt"><strong>Source for SQL reporting</strong>“Built a weekly SQL report for the operations team.”</p>
  </figure>
}

function ReviewVisual() {
  return <figure className="mc-visual mc-visual-review">
    <figcaption className="mc-card-label">Example · Wording review</figcaption>
    <div className="mc-review-compare">
      <div><span className="mc-card-label">Original</span><p>Was responsible for building a weekly SQL report for the operations team.</p></div>
      <div><span className="mc-card-label">Suggested</span><p>Built a weekly SQL report for the operations team.</p></div>
    </div>
    <p className="mc-review-note"><Icon name="shield" /> Same tool, cadence and team. Clearer wording.</p>
  </figure>
}

const visuals = { source: SourceVisual, alignment: AlignmentVisual, review: ReviewVisual }

export function FeatureShowcases({
  heading = 'You can see what changed, and why.',
  intro = 'Keep the source within reach, check the evidence against the job, and decide what belongs in your next application.',
  eyebrow = 'Inside Resume Enhancer',
} = {}) {
  return <section className="mk-section mc-features">
    <div className="mk-container">
      <Heading heading={heading} intro={intro} eyebrow={eyebrow} />
      <div className="mc-showcases">
        {featureShowcases.map(({ id, label, title, description, points, link }) => {
          const Visual = visuals[id]
          return <article className="mc-showcase" key={id} data-mk-reveal>
            <div className="mc-showcase-copy">
              <p className="mc-card-label">{label}</p>
              <h3>{title}</h3>
              <p>{description}</p>
              <ul className="mc-checklist" role="list">
                {points.map(point => <li key={point}><Icon name="check" /><span>{point}</span></li>)}
              </ul>
              <InlineLink link={link} />
            </div>
            <Visual />
          </article>
        })}
      </div>
    </div>
  </section>
}

export function PricingSection({
  heading = 'What you can use today.',
  intro = 'There is no checkout. Preview access describes what is available now; it is not a published subscription plan.',
  eyebrow = 'Availability',
  id = 'pricing',
} = {}) {
  return <section className="mk-section mc-pricing" id={id}>
    <div className="mk-container">
      <Heading heading={heading} intro={intro} eyebrow={eyebrow} />
      <div className="mc-pricing-grid" data-mk-reveal>
        <article className="mc-price-card" data-mk-stagger>
          <Badge tone="teal">Open to explore</Badge>
          <h3>Public product preview</h3>
          <p>Get a feel for the workflow with sample content. There’s no account, file upload, or payment step.</p>
          <ul className="mc-checklist" role="list">
            {['Walk through a tailoring project', 'Try an example alignment review', 'Compare sample bullet rewrites'].map(item => <li key={item}><Icon name="check" /><span>{item}</span></li>)}
          </ul>
          <InlineLink link={links.demo} />
        </article>
        <article className="mc-price-card" data-mk-stagger>
          <Badge>Requires setup</Badge>
          <h3>Resume Studio</h3>
          <p>The workspace requires sign-in and configured account and storage services.</p>
          <ul className="mc-checklist" role="list">
            {['Import and save your resume', 'Tailor a version for a specific job', 'Export a saved version as PDF or DOCX'].map(item => <li key={item}><Icon name="check" /><span>{item}</span></li>)}
          </ul>
          <InlineLink link={links.studio} />
        </article>
        <article className="mc-price-card mc-price-pending" data-mk-stagger>
          <Badge tone="neutral">Not yet announced</Badge>
          <h3>Free and premium plans</h3>
          <p>Planned offerings only. Subscription prices, plan limits and premium entitlements have not been published. There is no checkout.</p>
          <InlineLink link={links.faq} />
        </article>
      </div>
    </div>
  </section>
}

function Questions({ items }) {
  return <div className="mc-questions">
    {items.map(({ question, answer, link }) => <details className="mc-question" key={question}>
      <summary><span>{question}</span><span className="mc-question-icon" aria-hidden="true" /></summary>
      <div className="mc-answer"><p>{answer}</p>{link && <InlineLink link={link} />}</div>
    </details>)}
  </div>
}

export function FAQSection({
  heading = 'A few things worth knowing.',
  intro = 'What to expect from your files, your alignment results, and optional AI.',
  eyebrow = 'FAQ',
  id = 'questions',
  groups,
  items = featuredFAQs,
  actions = groups ? [] : [links.faq],
} = {}) {
  return <section className="mk-section mc-faq" id={id}>
    <div className="mk-container">
      <div className="mc-faq-layout">
        <div>
          <Heading heading={heading} intro={intro} eyebrow={eyebrow} />
          <Actions links={actions} />
        </div>
        {groups ? <div className="mc-faq-groups">
          {groups.map(group => <section key={group.id} id={group.id} aria-labelledby={`${group.id}-heading`}>
            <h3 id={`${group.id}-heading`}>{group.title}</h3>
            <Questions items={group.items} />
          </section>)}
        </div> : <Questions items={items} />}
      </div>
    </div>
  </section>
}

export function ConversionSection({
  heading = 'See what your experience already has to say.',
  intro = 'Start with a sample role and resume. See how the workflow helps you decide what to keep, clarify, or leave out.',
  eyebrow = 'Take the next step',
  actions = [links.demo, links.tour],
} = {}) {
  return <section className="mk-section mc-conversion">
    <div className="mk-container">
      <div className="mc-conversion-panel" data-mk-reveal>
        <div>
          <Heading heading={heading} intro={intro} eyebrow={eyebrow} />
          <Actions links={actions} />
        </div>
        <div className="mc-conversion-art" aria-hidden="true">
          <span><Icon name="document" /></span><span><Icon name="check" /></span>
        </div>
      </div>
    </div>
  </section>
}

function PageHero({ page, slug }) {
  return <header className="mk-section mc-hero" data-page={slug}>
    <div className={`mk-container mc-hero-layout${page.highlight ? ' mc-hero-has-highlight' : ''}`}>
      <div className="mc-hero-copy">
        <Heading as="h1" heading={page.heading} intro={page.intro} eyebrow={page.eyebrow} />
        <Actions links={page.actions} />
      </div>
      {page.highlight && <aside className="mc-hero-highlight" aria-label="Resume Enhancer at a glance">
        <div className="mc-highlight-top"><IconTile name={page.highlight.icon} /><Badge tone="teal">Product preview</Badge></div>
        <p className="mc-card-label">{page.highlight.label}</p>
        <p className="mc-highlight-title">{page.highlight.title}</p>
        <ul className="mc-checklist" role="list">
          {page.highlight.lines.map(line => <li key={line}><Icon name="check" /><span>{line}</span></li>)}
        </ul>
      </aside>}
    </div>
  </header>
}

function Guides({ heading, intro, eyebrow, cards, id }) {
  return <section className="mk-section mc-guides" id={id}>
    <div className="mk-container">
      <Heading heading={heading} intro={intro} eyebrow={eyebrow} />
      <div className="mc-guide-grid" data-mk-reveal>
        {cards.map(({ title, description, icon, link }) => <article className="mc-guide" key={title} data-mk-stagger>
          <IconTile name={icon} />
          <h3>{title}</h3>
          <p>{description}</p>
          {link && <InlineLink link={link} />}
        </article>)}
      </div>
    </div>
  </section>
}

function HowItWorks() {
  return <>
    <WorkflowSection detailed heading="Four steps, from source to export."
      intro="Each step gives you a chance to check the content before you use it in your application."
      actions={[links.studio, links.demo]} />
    <Guides heading="Keep the workflow honest." eyebrow="Before you send"
      intro="A stronger resume makes good evidence easier to read. It doesn’t turn a gap into a match."
      cards={[
        { icon: 'search', title: 'Review the full requirement', description: 'Read what the employer asks for, then check whether the source line supports the whole requirement or only part of it.', link: { href: '/faq#matching', label: 'How alignment works' } },
        { icon: 'check', title: 'Make the final call', description: 'Keep a proposed edit only if you can explain it. The same applies to AI-assisted wording when that option is configured.', link: { href: '/demo#bullet-demo', label: 'Review a sample rewrite' } },
        { icon: 'document', title: 'Check the file you’ll send', description: 'Open your saved PDF or DOCX and check that the latest changes appear where you expect them.', link: { href: '/help#exports', label: 'Get export help' } },
      ]} />
  </>
}

function TourContent() {
  return <>
    <section className="mk-section mc-interactive" id="tour" aria-labelledby="tour-heading">
      <div className="mk-container">
        <Heading id="tour-heading" eyebrow="Sample workspace" heading="Walk through the project."
          intro="Use the steps to see what the project shows you before and after you make a decision." />
        <ProductTour />
      </div>
    </section>
    <ConversionSection heading="Try making the review decisions yourself."
      intro="Compare sample alignment and decide which wording you’d keep."
      actions={[links.demo, links.workflow]} />
  </>
}

function DemoContent() {
  return <>
    <section className="mk-section mc-interactive" id="alignment-demo" aria-labelledby="alignment-demo-heading">
      <div className="mk-container">
        <Heading id="alignment-demo-heading" eyebrow="01 · Match the role" heading="What changes when the evidence changes?"
          intro="Compare the original and revised versions side by side. The sample shows which details the candidate’s notes support and which skills still lack evidence. It is not an official ATS score." />
        <ScoreDemo />
      </div>
    </section>
    <section className="mk-section mc-interactive mc-interactive-mint" id="bullet-demo" aria-labelledby="bullet-demo-heading">
      <div className="mk-container">
        <Heading id="bullet-demo-heading" eyebrow="02 · Review the wording" heading="Which version would you send?"
          intro="Compare an original bullet with a sample rewrite. Look for clearer wording and the same underlying facts." />
        <BulletDemo />
      </div>
    </section>
    <section className="mk-section mc-interactive" id="demo-walkthrough" aria-labelledby="demo-walkthrough-heading">
      <div className="mk-container">
        <Heading id="demo-walkthrough-heading" eyebrow="03 · Follow the whole process" heading="Walk the sample from input to export."
          intro="Explore each step, then download a plain-text copy of the fictional result." />
        <ProductTour />
      </div>
    </section>
    <ConversionSection heading="See where these decisions fit in the workflow."
      intro="Walk through a full project, or open Studio if your account and storage are configured."
      actions={[links.tour, links.studio]} />
  </>
}

function AboutContent() {
  return <>
    <section className="mk-section mc-about-statement">
      <div className="mk-container">
        <div className="mc-about-panel" data-mk-reveal>
          <IconTile name="shield" />
          <div>
            <p className="mc-card-label">What we’re building</p>
            <h2>Show the work. Keep the judgment human.</h2>
            <p>Tailoring a resume means noticing which work matters for a specific job. Resume Enhancer keeps the original and the proposed changes in view, so you can explain how you got from one to the other.</p>
          </div>
        </div>
      </div>
    </section>
    <Guides heading="How that shows up in the product." eyebrow="Design choices" cards={[
      { icon: 'document', title: 'Protect the starting point', description: 'The original upload lives separately from drafts and approved versions.' },
      { icon: 'search', title: 'Make matches explainable', description: 'See the requirements and the source text behind each match, including where the evidence falls short.' },
      { icon: 'check', title: 'Leave decisions with you', description: 'Review the suggestions and save the version you want. The product doesn’t promise an ATS outcome or interview.' },
    ]} />
    <ConversionSection heading="See the principles in practice." actions={[links.tour, links.demo]} />
  </>
}

function ContactContent() {
  return <Guides heading="Choose the help you need." eyebrow="Self-service"
    intro="These links open the corresponding tools and guides; they do not submit a request to a support team."
    cards={[
      { icon: 'shield', title: 'Can’t sign in?', description: 'Start with password recovery. The account help guide explains what to check if the email doesn’t arrive.', link: links.reset },
      { icon: 'upload', title: 'Stuck on an upload or export?', description: 'Check your file type, selectable text and size. If you can’t export, check that the version you want is saved.', link: { href: '/help#imports', label: 'Troubleshoot files' } },
      { icon: 'settings', title: 'Need to manage your account?', description: 'Sign in to manage your display name and review the account deletion option in Settings.', link: links.settings },
    ]} />
}

function HelpContent() {
  return <section className="mk-section mc-help">
    <div className="mk-container">
      <Heading heading="Troubleshoot common problems." eyebrow="Step by step"
        intro="Use the signed-in workspace for saved files and projects. If it’s unavailable, you can still explore with the public demo." />
      <div className="mc-help-layout">
        <nav className="mc-help-nav" aria-label="Help topics">
          <p className="mc-card-label">On this page</p>
          <ul role="list">{helpTopics.map(({ id, title }) => <li key={id}><a href={`#${id}`} className="mk-link">{title}</a></li>)}</ul>
        </nav>
        <div className="mc-help-topics">
          {helpTopics.map(({ id, icon, title, steps, link }) => <section key={id} id={id} className="mc-help-topic" aria-labelledby={`${id}-heading`}>
            <IconTile name={icon} />
            <h3 id={`${id}-heading`}>{title}</h3>
            <ol>{steps.map(step => <li key={step}>{step}</li>)}</ol>
            <InlineLink link={link} />
          </section>)}
        </div>
      </div>
    </div>
  </section>
}

function ResourcesContent() {
  return <>
    <section className="mk-section mc-resources" id="resume-checklist">
      <div className="mk-container">
        <Heading heading="Your pre-send resume checklist." eyebrow="Save for your next application"
          intro="Work through these checks to make the resume easier to read and to avoid sending a claim you can’t support." />
        <ol className="mc-resume-checklist" role="list" data-mk-reveal>
          {resumeChecklist.map(({ title, description }, index) => <li key={title} data-mk-stagger>
            <span className="mc-step-num" aria-hidden="true">{`0${index + 1}`}</span>
            <div><h3>{title}</h3><p>{description}</p></div>
          </li>)}
        </ol>
      </div>
    </section>
    <Guides heading="Put the checklist to work." eyebrow="Practice with a sample" cards={[
      { icon: 'document', title: 'Import, review and export', description: 'Follow the complete workflow and see where to check the source, confirm changes, and save a version.', link: links.workflow },
      { icon: 'search', title: 'Try a simple phrase check', description: 'Paste synthetic resume text and a short list of phrases to see when the tool finds an exact phrase.', link: links.comparison },
      { icon: 'spark', title: 'Practice reviewing a bullet', description: 'Compare sample wording against the same evidence and decide whether the rewrite is clearer.', link: { href: '/demo#bullet-demo', label: 'Open the bullet demo' } },
    ]} />
  </>
}

function BlogContent() {
  return <Guides heading="Useful reads while the blog is empty." eyebrow="Existing guides"
    intro="These are product guides and examples you can use now."
    cards={[
      { icon: 'upload', title: 'Prepare your resume for import', description: 'Check supported formats and what to do if the document has no selectable text.', link: { href: '/help#imports', label: 'Read the import guide' } },
      { icon: 'search', title: 'Understand what alignment measures', description: 'Learn what a match means, where it falls short, and why it’s different from an employer’s ATS results.', link: { href: '/faq#matching', label: 'Read the alignment FAQ' } },
      { icon: 'check', title: 'Check a resume before sending', description: 'Use a four-step checklist to verify your source, claims and final download.', link: { href: '/resources#resume-checklist', label: 'Use the resume checklist' } },
    ]} />
}

const legalNotes = {
  privacy: {
    heading: 'What’s documented in the preview',
    sections: [
      { title: 'Your original and edited versions are separate', description: 'In the configured workspace, the original upload is stored separately from your saved edits. This describes the current implementation; it is not a retention promise.' },
      { title: 'Account settings', description: 'Signed-in users can find the account deletion workflow in Settings. A public retention and backup-erasure policy is still pending.', link: links.settings },
      { title: 'Explore without uploading', description: 'Use the examples to see alignment and review suggestions without creating an account or supplying a document.', link: links.demo },
    ],
  },
  terms: {
    heading: 'What the preview offers today',
    sections: [
      { title: 'Product availability', description: 'The public tour and demos are available with sample content. Saved resume work requires configured account and storage services.' },
      { title: 'No checkout', description: 'ApplyRix does not currently accept payments or offer published subscription prices or plan limits.', link: { href: '/pricing', label: 'Check pricing and availability' } },
      { title: 'Review before you use an export', description: 'Alignment and suggested changes are review aids. They are not official ATS results or guarantees of a screening or hiring outcome.' },
    ],
  },
}

function LegalContent({ slug }) {
  const { heading, sections } = legalNotes[slug]
  return <section className="mk-section mc-legal">
    <div className="mk-container">
      <div className="mc-legal-panel">
        <Heading heading={heading} eyebrow="Development status" />
        {sections.map(({ title, description, link }) => <article key={title}>
          <h3>{title}</h3><p>{description}</p>{link && <InlineLink link={link} />}
        </article>)}
      </div>
    </div>
  </section>
}

function PageContent({ slug }) {
  switch (slug) {
    case 'features':
      return <><FeatureShowcases /><ConversionSection /></>
    case 'how-it-works':
      return <HowItWorks />
    case 'product-tour':
      return <TourContent />
    case 'demo':
      return <DemoContent />
    case 'pricing':
      return <PricingSection />
    case 'about':
      return <AboutContent />
    case 'contact':
      return <ContactContent />
    case 'faq':
      return <FAQSection heading="Find an answer by topic." intro="Select a question to read its answer."
        eyebrow="The answers" groups={faqGroups} actions={[links.help]} />
    case 'help':
      return <HelpContent />
    case 'resources':
      return <ResourcesContent />
    case 'blog':
      return <BlogContent />
    case 'privacy':
    case 'terms':
      return <LegalContent slug={slug} />
    default:
      return null
  }
}

export function MarketingPage({ slug, page = publicPages[slug] }) {
  if (!page) return null
  return <main className="marketing mc-page" id="main-content" tabIndex={-1}>
    <Motion>
      <PageHero page={page} slug={slug} />
      <PageContent slug={slug} />
    </Motion>
  </main>
}
