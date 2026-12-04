import './styles.css'

export const metadata = {
  title: 'ApplyRix | Career workspace',
  description: 'Tools to tailor your resume and organize your next career move.',
}

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>
}
