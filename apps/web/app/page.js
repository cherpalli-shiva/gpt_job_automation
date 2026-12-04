import { enabled, services } from '../lib/services'
import Brand from './components/brand'
import WorkspacePreview from './components/workspace-preview'
import './landing.css'

export default function Home() {
  return (
    <>
      <main className="landing-main">
        <section className="landing-hero">
          <div className="landing-frame">
            <div className="landing-copy">
              <p className="eyebrow landing-eyebrow"><span aria-hidden="true">✦</span> Your career, uncomplicated</p>
              <h1>Your next move<br />{' '}starts with <span className="landing-accent">clarity</span><span className="landing-period">.</span></h1>
              <p className="landing-lead">One workspace to improve your resume, prepare for the right opportunities, and feel ready for what’s next.</p>
              <div className="landing-actions">
                <a className="button" href="#services">Explore ApplyRix <span aria-hidden="true">↗</span></a>
                <a className="landing-secondary" href="/how-it-works"><span aria-hidden="true">▶</span>See how it works</a>
              </div>
              <div className="landing-markets">
                <span className="market-badges" aria-hidden="true"><b>US</b><b>IN</b><b>✦</b></span>
                <p>Designed for ambitious job seekers <strong>across the US and India</strong></p>
              </div>
            </div>
            <WorkspacePreview />
          </div>
          <div className="landing-rule" aria-hidden="true">
            <span>Built with your next chapter in mind</span><span>Resumes <b>·</b> Opportunities <b>·</b> Momentum</span>
          </div>
        </section>
        <div className="landing-content">
          <section id="services" tabIndex={-1}>
            <h2>Explore our services</h2>
            <div className="cards">
              {services.map(service => <article key={service.id}>
                <h3>{service.name}</h3><p>{service.description}</p>
                {enabled(service) ? <a href={`/services/${service.slug}`}>Explore service →</a> : <p>Coming soon</p>}
              </article>)}
            </div>
          </section>
          <section className="home-details">
            <h2>From original to tailored</h2>
            <p>Review your imported resume, compare it with the role, and export your saved version.</p>
            <div className="comparison" aria-label="Example resume comparison">
              <h3>Resume comparison</h3>
              <div className="papers">
                <article><small>ORIGINAL</small><p>Managed weekly reports for the operations team.</p></article>
                <article><small>TAILORED</small><p>Prepared weekly operations reports to track team performance.</p></article>
              </div>
            </div>
            <h2>Frequently asked questions</h2>
            <details><summary>Does ApplyRix change my original resume?</summary><p>Original uploads are kept separately from edited versions.</p></details>
            <details><summary>Which documents can I import?</summary><p>Text-readable PDF and DOCX documents up to 5 MiB.</p></details>
            <h2>Start with your own experience</h2>
            <a className="button" href="/signup">Get started</a>
          </section>
        </div>
      </main>
      <footer>
        <Brand />
        <nav aria-label="Footer"><a href="/services">Services</a><a href="/about">About</a><a href="/features">Features</a><a href="/pricing">Pricing</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></nav>
      </footer>
    </>
  )
}
