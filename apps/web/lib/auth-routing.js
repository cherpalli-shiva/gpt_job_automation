const fallback = '/dashboard'

export function safeDestination(value) {
  if (typeof value !== 'string' || value.length > 1500 || /[\\\s\u0000-\u001f\u007f]/.test(value)
      || !/^\/(dashboard|admin)(\/|\?|$)/.test(value)) return fallback
  const url = new URL(value, 'https://applyrix.invalid')
  if (!/^\/(dashboard|admin)(\/|$)/.test(url.pathname) || /%/.test(url.pathname)) return fallback
  return url.pathname + url.search
}

export function accountLink(route, next, notice) {
  const params = new URLSearchParams()
  if (safeDestination(next) !== fallback) params.set('next', safeDestination(next))
  if (notice) params.set('notice', notice)
  return route + (params.size ? '?' + params : '')
}

export function authOrigin() {
  try {
    const url = new URL(process.env.APP_ORIGIN)
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null
    return url.protocol === 'https:' || (local && url.protocol === 'http:') ? url.origin : null
  } catch {
    return null
  }
}

export function authCookie(options = {}) {
  return { ...options, httpOnly: true, sameSite: 'lax', secure: authOrigin()?.startsWith('https:') ?? true, path: '/' }
}

export function stagingAccessAllowed(email) {
  if (process.env.APP_ENV !== 'staging') return true
  if (typeof email !== 'string' || !email.trim()) return false
  return (process.env.APPLYRIX_STAGING_ALLOWED_EMAILS ?? '').split(',')
    .some(address => address.trim().toLowerCase() === email.trim().toLowerCase())
}

export const destinationCookie = 'applyrix-auth-next'
export const recoveryCookie = 'applyrix-password-recovery'
