import { enabled, services } from '../lib/services'

export default function Home() {
  return (
    <>
      <header><a className="brand" href="/">◈ ApplyRix</a><nav><a href="/services">Services</a><a href="/dashboard">Workspace</a><a href="/login">Sign in</a></nav></header>
      <main>
        <section className="hero">
          <div>
            <p className="eyebrow">YOUR CAREER WORKSPACE</p>
            <h1>Make your next move count.</h1>
            <p>Tailor your resume to the role you want, grounded in the experience you already have.</p>
            <a className="button" href="#services">Explore services <span aria-hidden="true">↗</span></a>
          </div>
          <div className="comparison" aria-label="Example resume comparison">
            <h2>Resume comparison</h2>
            <div className="papers">
              <article><small>ORIGINAL</small><p>Managed weekly reports for the operations team.</p></article>
              <article><small>TAILORED</small><p>Prepared weekly operations reports to track team performance.</p></article>
            </div>
          </div>
        </section>
        <section id="services">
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
          <a href="/how-it-works">See how it works →</a>
          <h2>Frequently asked questions</h2>
          <details><summary>Does ApplyRix change my original resume?</summary><p>Original uploads are kept separately from edited versions.</p></details>
          <details><summary>Which documents can I import?</summary><p>Text-readable PDF and DOCX documents up to 5 MiB.</p></details>
          <h2>Start with your own experience</h2>
          <a className="button" href="/signup">Get started</a>
        </section>
      </main>
      <footer><a href="/about">About</a><a href="/features">Features</a><a href="/pricing">Pricing</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></footer>
    </>
  )
}
