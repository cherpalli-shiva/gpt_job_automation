import { notFound } from 'next/navigation'
import { enabled, services } from '../../../lib/services'

export default async function Service({ params }) {
  const { slug } = await params
  const service = services.find(entry => entry.slug === slug)
  if (!service || !enabled(service)) notFound()
  return <main><p><a href="/services">All services</a></p><h1>{service.name}</h1>
    <p>{service.description}</p><a className="button" href={service.route}>Open workspace</a>
  </main>
}
