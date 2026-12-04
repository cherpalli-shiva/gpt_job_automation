// Shared heading and conversion slots for product pages and future campaign landing pages.
export function MarketingHeading({ id, label, title, description, level = 'h2', children }) {
  const Heading = level
  return <header className="mk-heading">
    {label && <p className="mk-eyebrow">{label}</p>}
    <Heading id={id}>{title}</Heading>
    {description && <p>{description}</p>}
    {children}
  </header>
}

export function MarketingBand({ id, label, title, description, tone = 'white', children }) {
  const headingId = `${id}-heading`
  return <section id={id} className={`mk-section mk-section--${tone}`} aria-labelledby={headingId}>
    <div className="mk-container" data-mk-reveal>
      <MarketingHeading id={headingId} label={label} title={title} description={description} />
      {children}
    </div>
  </section>
}
