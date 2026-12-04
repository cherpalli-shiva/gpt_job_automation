import { enabled, services } from '../../lib/services'

export default function Marketplace() {
  return <main><p><a href="/">ApplyRix</a></p><h1>Services</h1><section className="cards">
    {services.map(service => <article key={service.id}>
      <p className="eyebrow">{service.category}</p><h2>{service.name}</h2><p>{service.description}</p>
      {enabled(service) ? <a href={`/services/${service.slug}`}>View service →</a> : <p>Coming soon</p>}
    </article>)}
  </section></main>
}
