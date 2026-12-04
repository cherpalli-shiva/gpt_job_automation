import { publicPages } from '../lib/marketing-content'
import { publicSite } from '../lib/public-metadata'
import { enabled, services } from '../lib/services'

export default function sitemap() {
  const { origin, indexable } = publicSite()
  if (!indexable) return []

  const paths = [
    '/',
    '/services',
    ...Object.entries(publicPages).filter(([, page]) => !page.noindex).map(([slug]) => `/${slug}`),
    ...services.filter(service => enabled(service) || service.preview).map(service => `/services/${service.slug}`),
  ]

  return paths.map(path => ({ url: path === '/' ? origin : new URL(path, origin).href }))
}
