'use client'

import Icon from './site-icon'
import { usePathname } from 'next/navigation'
import Brand from './brand'
import useMenuDisclosure from './use-menu-disclosure'
import '../marketing.css'

const links = [
  ['/features', 'Features'],
  ['/product-tour', 'Product Tour'],
  ['/how-it-works', 'How It Works'],
  ['/pricing', 'Pricing'],
]

function isWorkspace(path) {
  return /^\/(?:dashboard|admin)(?:\/|$)/.test(path)
}

export function PublicOnly({ children }) {
  return isWorkspace(usePathname()) ? null : children
}

export default function SiteHeader({ resumeEnabled = true, accountEnabled = false }) {
  const path = usePathname()
  const { expanded, setExpanded, wrapper, toggle } = useMenuDisclosure()
  const services = useMenuDisclosure()
  if (isWorkspace(path)) return null

  const landing = path === '/'
  function closeMenus() {
    setExpanded(false)
    services.setExpanded(false)
  }

  return <>
    <a className="mk-skip" href="#main-content">Skip to content</a>
    {landing && <div className="site-announcement">
      <strong>Product preview</strong>
      <a href="/services/application-tracker">Explore the application board <Icon name="outward" /></a>
    </div>}
    <header className="site-header site-header--public" ref={wrapper}>
      <Brand />
      <button type="button" className="site-menu-toggle" ref={toggle} aria-label="Main menu"
        aria-expanded={expanded} aria-controls="site-navigation" onClick={() => setExpanded(!expanded)}>
        <span aria-hidden="true" />
      </button>
      <nav aria-label="Main navigation" id="site-navigation" data-expanded={expanded}
        onKeyDown={event => {
          if (event.key === 'Escape' && services.expanded) {
            event.nativeEvent.stopImmediatePropagation()
            event.stopPropagation()
            services.setExpanded(false)
            services.toggle.current?.focus()
          }
        }}
        onClick={event => {
          if (event.target.closest('a')) closeMenus()
        }}>
        <div className="site-nav-links">
          <div className="mk-services-nav" ref={services.wrapper}>
            <button type="button" className="mk-services-toggle" ref={services.toggle}
              aria-expanded={services.expanded} aria-controls="services-navigation"
              onClick={() => services.setExpanded(!services.expanded)}>Services <span aria-hidden="true" /></button>
            <div className="mk-services-menu" id="services-navigation" hidden={!services.expanded}>
              <a href="/services" aria-current={path === '/services' ? 'page' : undefined}>All services</a>
              {resumeEnabled && <a href="/services/resume-enhancer" aria-current={path === '/services/resume-enhancer' ? 'page' : undefined}>Resume Enhancer</a>}
              <a href="/services/job-application-automation">Job Application Automation</a>
              <a href="/services/application-tracker">Application Tracker</a>
            </div>
          </div>
          {links.map(([url, name]) =>
            <a key={url} href={url} aria-current={path === url ? 'page' : undefined}>{name}</a>
          )}
        </div>
        <div className="site-nav-actions">
          <a href="/login" aria-current={path === '/login' ? 'page' : undefined}>Sign In</a>
          <a className="nav-action" href={accountEnabled ? '/signup' : '/demo'}>Get Started <Icon name="outward" /></a>
        </div>
      </nav>
    </header>
  </>
}
