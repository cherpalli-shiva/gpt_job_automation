export default function Dashboard() {
  return (
    <>
      <header><a className="brand" href="/">◈ ApplyRix</a><nav><a href="/#services">All services</a></nav></header>
      <main>
        <p className="eyebrow">WORKSPACE</p>
        <h1>Your services</h1>
        <section className="cards" aria-label="Services">
          <article><h2>Resume Enhancer</h2><p>Check phrases against your resume.</p><a href="/dashboard/resume">Compare phrases →</a></article>
        </section>
      </main>
    </>
  )
}
