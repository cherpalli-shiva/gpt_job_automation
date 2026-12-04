import localFont from 'next/font/local'
import './theme.css'
import './styles.css'
import SiteHeader, { PublicOnly } from './components/site-header'
import SiteFooter from './components/marketing/site-footer'
import { enabled, services } from '../lib/services'
import { noIndex, publicSite } from '../lib/public-metadata'

const inter = localFont({
  src: '../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  weight: '100 900',
  display: 'swap',
  fallback: ['Inter', 'system-ui', 'sans-serif'],
  adjustFontFallback: false,
  variable: '--font',
})

export const metadata = {
  metadataBase: new URL(publicSite().origin),
  title: { default: 'ApplyRix | Career workspace', template: '%s | ApplyRix' },
  description: 'Tools to tailor your resume and organize your next career move.',
  robots: noIndex,
}

export default function RootLayout({ children }) {
  const resumeEnabled = enabled(services.find(service => service.id === 'resume-enhancer'))
  const accountEnabled = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY)
  return <html lang="en"><body className={inter.variable}>
    <SiteHeader resumeEnabled={resumeEnabled} accountEnabled={accountEnabled} />
    {children}
    <PublicOnly><SiteFooter /></PublicOnly>
  </body></html>
}
