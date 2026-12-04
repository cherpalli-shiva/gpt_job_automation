'use client'

import { usePathname } from 'next/navigation'
import Brand from './brand'
import useMenuDisclosure from './use-menu-disclosure'

const landingLinks = [
  ['/features', 'Features'],
  ['#product-tour', 'Product tour'],
  ['/how-it-works', 'How it works'],
  ['/pricing', 'Pricing'],
]

const publicLinks = [
  ['/services', 'Services'],
  ['/dashboard', 'Workspace'],
]

export default function SiteHeader() {
  const path = usePathname()
  const { expanded, setExpanded, wrapper, toggle } = useMenuDisclosure()
  if (/^\/(?:dashboard|admin)(?:\/|$)/.test(path)) return null

  const landing = path === '/'
  return <>
    {landing && <div className="site-announcement">
      <strong>New V2</strong>
      <span>Something better is on the way for your career.</span>
      <a href="#product-tour">Take a first look <span aria-hidden="true">↗</span></a>
    </div>}
    <header className={`site-header${landing ? ' site-header--landing' : ''}`} ref={wrapper}>
      <Brand />
      <button type="button" className="site-menu-toggle" ref={toggle} aria-label="Main menu"
        aria-expanded={expanded} aria-controls="site-navigation" onClick={() => setExpanded(!expanded)}>
        <span aria-hidden="true" />
      </button>
      <nav aria-label="Main navigation" id="site-navigation" data-expanded={expanded}
        onClick={event => {
          if (event.target.closest('a')) setExpanded(false)
        }}>
        <div className="site-nav-links">
          {(landing ? landingLinks : publicLinks).map(([url, name]) =>
            <a key={url} href={url} aria-current={path === url ? 'page' : undefined}>{name}</a>
          )}
        </div>
        <div className="site-nav-actions">
          <a className={landing ? undefined : 'nav-action'} href="/login">Sign in</a>
          {landing && <a className="nav-action" href="/dashboard">Open workspace <span aria-hidden="true">↗</span></a>}
        </div>
      </nav>
    </header>
  </>
}
