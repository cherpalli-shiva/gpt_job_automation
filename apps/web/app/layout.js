import '@fontsource-variable/inter/wght.css'
import './theme.css'
import './styles.css'
import SiteHeader from './components/site-header'

export const metadata = {
  title: 'ApplyRix | Career workspace',
  description: 'Tools to tailor your resume and organize your next career move.',
}

export default function RootLayout({ children }) {
  return <html lang="en"><body><SiteHeader />{children}</body></html>
}
