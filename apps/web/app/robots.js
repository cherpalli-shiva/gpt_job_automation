import { publicSite } from '../lib/public-metadata'

export default function robots() {
  const { origin, indexable } = publicSite()
  if (!indexable) return { rules: { userAgent: '*', disallow: '/' } }

  return {
    // Let crawlers read noindex on public-facing auth and preview pages.
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: new URL('/sitemap.xml', origin).href,
  }
}
