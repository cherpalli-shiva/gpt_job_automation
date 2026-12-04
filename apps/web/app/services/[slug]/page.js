import { notFound } from 'next/navigation'
import { enabled, services } from '../../../lib/services'
import '../../dashboard/resume-enhancer/enhancer.css'

export default async function Service({ params }) {
  const { slug } = await params
  const service = services.find(entry => entry.slug === slug)
  if (!service || !enabled(service)) notFound()
  if (service.id === 'resume-enhancer') return <main className="enhancer re-service">
    <div className="re-overview">
      <header className="re-heading">
        <p><a href="/services">All services</a> <span aria-hidden="true">/</span> {service.name}</p>
        <p className="eyebrow re-service-label">Resume Enhancer</p>
        <h1>Make your experience stand out. Truthfully.</h1>
        <p>{service.description}</p>
        <div className="re-actions re-service-actions">
          <a className="button" href={service.route}>Open workspace <span aria-hidden="true">↗</span></a>
          <a href="/how-it-works">See how it works</a>
        </div>
      </header>
      <section className="re-panel re-service-example" aria-label="Illustrative resume review">
        <span className="re-chip">Illustrative review</span>
        <h2>Review the wording before you save</h2>
        <dl>
          <div data-variant="original"><dt>Original</dt><dd>I developed SQL reports in order to track weekly service requests.</dd></div>
          <div data-variant="proposed"><dt>Proposed</dt><dd>Developed SQL reports to track weekly service requests.</dd></div>
          <div><dt>Why it changed</dt><dd>Clearer language, with the original facts intact.</dd></div>
        </dl>
      </section>
    </div>
    <section className="cards" aria-label="Resume Enhancer workflow">
      <article><h2>1. Import and review</h2><p>Start with a PDF or DOCX. Check the extracted sections against your original.</p></article>
      <article><h2>2. Compare and tailor</h2><p>Add a target role, inspect the evidence, and decide which wording changes to keep.</p></article>
      <article><h2>3. Save and export</h2><p>Save a version and download it as PDF or DOCX. Your original stays separate.</p></article>
    </section>
  </main>
  return <main><p><a href="/services">All services</a></p><h1>{service.name}</h1>
    <p>{service.description}</p><a className="button" href={service.route}>Open workspace</a>
  </main>
}
