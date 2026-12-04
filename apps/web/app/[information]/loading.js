export default function LoadingInformation() {
  return <main className="marketing mk-section" aria-busy="true">
    <div className="mk-container">
      <p role="status">Loading this guide…</p>
      <div className="mk-skeleton" aria-hidden="true"><span /><span /><span /></div>
    </div>
  </main>
}
