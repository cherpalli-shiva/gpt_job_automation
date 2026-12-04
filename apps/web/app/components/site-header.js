'use client'

import { usePathname } from 'next/navigation'

export default function SiteHeader() {
  const path = usePathname()
  const workspace = path.startsWith('/dashboard') || path === '/admin'
  return <header className="site-header">
    <a className="brand" href="/"><span aria-hidden="true">◈</span> ApplyRix</a>
    <nav aria-label="Main navigation">
      <a href="/services" aria-current={path === '/services' ? 'page' : undefined}>Services</a>
      <a href="/dashboard">Workspace</a>
      {!workspace && <a className="nav-action" href="/login">Sign in</a>}
    </nav>
  </header>
}
