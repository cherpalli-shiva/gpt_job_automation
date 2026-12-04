'use client'

import { usePathname } from 'next/navigation'
import { productStatus, servicePath, services } from '../../lib/services'
import Brand from './brand'
import useMenuDisclosure from './use-menu-disclosure'
import '../marketing.css'
import './public-navigation.css'

const links = [
  ['/features', 'Features'],
  ['/product-tour', 'Product Tour'],
  ['/how-it-works', 'How It Works'],
  ['/pricing', 'Pricing'],
  ['/resources', 'Resources'],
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
  const productsMenu = useMenuDisclosure()
  if (isWorkspace(path)) return null

  const landing = path === '/'
  function closeMenus() {
    setExpanded(false)
    productsMenu.setExpanded(false)
  }

  return <>
    <a className="mk-skip" href="#main-content">Skip to content</a>
    {landing && <div className="site-announcement">
      <strong>Product preview</strong>
      <a href="/services">Explore the ApplyRix platform <span aria-hidden="true">↗</span></a>
    </div>}
    <header className="site-header site-header--public" ref={wrapper}>
      <Brand />
      <button type="button" className="site-menu-toggle" ref={toggle} aria-label="Main menu"
        aria-expanded={expanded} aria-controls="site-navigation" onClick={() => setExpanded(!expanded)}>
        <span aria-hidden="true" />
      </button>
      <nav aria-label="Main navigation" id="site-navigation" data-expanded={expanded}
        onKeyDown={event => {
          if (event.key === 'Escape' && productsMenu.expanded) {
            event.nativeEvent.stopImmediatePropagation()
            event.stopPropagation()
            productsMenu.setExpanded(false)
            productsMenu.toggle.current?.focus()
          }
        }}
        onClick={event => {
          if (event.target.closest('a')) closeMenus()
        }}>
        <div className="site-nav-links">
          <div className="mk-services-nav" ref={productsMenu.wrapper}>
            <button type="button" className="mk-services-toggle" ref={productsMenu.toggle}
              aria-expanded={productsMenu.expanded} aria-controls="services-navigation"
              onClick={() => productsMenu.setExpanded(!productsMenu.expanded)}>Services <span aria-hidden="true" /></button>
            <div className="mk-services-menu pn-menu" id="services-navigation" hidden={!productsMenu.expanded}>
              <a className="pn-directory" href="/services" aria-current={path === '/services' ? 'page' : undefined}>
                All services <span aria-hidden="true">→</span>
              </a>
              <ul className="pn-product-list" role="list">
                {services.map(service => <li key={service.id}>
                  <a href={servicePath(service)} aria-current={path === servicePath(service) ? 'page' : undefined}>
                    <span>{service.name}</span>
                    <small>{productStatus(service, Boolean(service.route && resumeEnabled))}</small>
                  </a>
                </li>)}
              </ul>
            </div>
          </div>
          {links.map(([url, name]) =>
            <a key={url} href={url} aria-current={path === url ? 'page' : undefined}>{name}</a>
          )}
        </div>
        <div className="site-nav-actions">
          <a href="/login" aria-current={path === '/login' ? 'page' : undefined}>Sign In</a>
          <a className="nav-action" href={accountEnabled ? '/signup' : '/demo'}>Get Started <span aria-hidden="true">↗</span></a>
        </div>
      </nav>
    </header>
  </>
}
