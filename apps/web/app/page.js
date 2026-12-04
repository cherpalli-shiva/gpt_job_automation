export default function Home() {
  return (
    <>
      <header><a className="brand" href="/">◈ ApplyRix</a><nav><a href="#services">Services</a><a href="/dashboard">Workspace</a></nav></header>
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
            <article><h3>Resume Enhancer</h3><p>Compare your resume with a job description.</p><a href="/dashboard">Open workspace →</a></article>
            <article><h3>Job Automation</h3><p>Coming soon</p></article>
            <article><h3>Email Automation</h3><p>Coming soon</p></article>
          </div>
        </section>
      </main>
    </>
  )
}
