const fallbackOrigin = 'http://localhost:3000'
const brand = 'ApplyRix'
const shareImage = {
  path: '/applyrix-social.png',
  type: 'image/png',
  width: 1200,
  height: 630,
  alt: 'ApplyRix — a workspace for your next career move',
}

function configuredOrigin(value) {
  // Require a root HTTPS origin with a DNS name, not a local URL or a URL
  // containing credentials, a path, query parameters, or a fragment.
  const hostname = /^https:\/\/([a-z0-9.-]+)(?::443)?\/?$/i.exec(value ?? '')?.[1]
  if (!hostname || hostname.length > 253 ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])$/i.test(hostname) ||
      /\.(?:localhost|local|internal|test|invalid|example)$/i.test(hostname) ||
      /(?:^|\.)(?:trycloudflare\.com|ngrok(?:-free)?\.(?:app|dev|io)|loca\.lt)$/i.test(hostname) ||
      /\s/.test(value)) return null

  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

export function publicSite() {
  const origin = configuredOrigin(process.env.APPLYRIX_PUBLIC_ORIGIN)
  return {
    origin: origin ?? fallbackOrigin,
    indexable: Boolean(origin && process.env.APPLYRIX_ALLOW_INDEXING === 'true' &&
      (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production')),
  }
}

export const noIndex = { index: false, follow: false }

export function pageMetadata(path, title, description, { noindex = false } = {}) {
  const { origin, indexable } = publicSite()
  const brandedTitle = `${title} | ${brand}`
  // Next doesn't apply the layout title template to the homepage at the same segment.
  const page = { title: { absolute: brandedTitle }, description, robots: noIndex }
  if (noindex || !indexable || typeof path !== 'string' ||
      !path.startsWith('/') || path.startsWith('//') || /[\\?#]/.test(path)) return page

  const url = new URL(path, origin)
  if (url.origin !== origin || url.pathname !== path) return page

  const canonical = path === '/' ? origin : url.href
  const { path: imagePath, ...imageDetails } = shareImage
  const images = [{ ...imageDetails, url: new URL(imagePath, origin).href }]

  return {
    ...page,
    robots: { index: true, follow: true },
    alternates: { canonical },
    openGraph: {
      type: 'website',
      siteName: brand,
      locale: 'en_US',
      title: brandedTitle,
      description,
      url: canonical,
      images,
    },
    twitter: { card: 'summary_large_image', title: brandedTitle, description, images },
  }
}
