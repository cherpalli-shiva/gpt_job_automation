'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { signOut } from '../auth/actions'

const destinations = [
  ['/dashboard', 'Overview'],
  ['/services', 'All services'],
  ['/dashboard/resume-enhancer', 'Resume Studio'],
  ['/dashboard/resume-enhancer/projects', 'Enhancement projects'],
]

export default function WorkspaceNav({ signedIn, administrator }) {
  const path = usePathname()
  const [expanded, setExpanded] = useState(false)
  const wrapper = useRef(null)
  const toggle = useRef(null)
  useEffect(() => {
    if (!expanded) return
    function dismiss(event) {
      if (event.type === 'keydown' && event.key === 'Escape') {
        setExpanded(false)
        toggle.current?.focus()
      } else if (event.type === 'pointerdown' && !wrapper.current?.contains(event.target)) {
        setExpanded(false)
      }
    }
    document.addEventListener('keydown', dismiss)
    document.addEventListener('pointerdown', dismiss)
    return () => {
      document.removeEventListener('keydown', dismiss)
      document.removeEventListener('pointerdown', dismiss)
    }
  }, [expanded])
  const links = signedIn ? [...destinations, ['/dashboard/settings', 'Settings']] : destinations.slice(0, 2)
  if (administrator) links.push(['/admin', 'Admin'])
  return <aside className="workspace-menu" ref={wrapper}>
    <button className="menu-toggle" ref={toggle} aria-expanded={expanded} aria-controls="workspace-navigation"
      onClick={() => setExpanded(!expanded)}>Workspace menu <span aria-hidden="true">{expanded ? '−' : '+'}</span></button>
    <nav aria-label="Workspace navigation" id="workspace-navigation" data-expanded={expanded}>
      {links.map(([url, name]) => <a key={url} href={url} aria-current={path === url ? 'page' : undefined}>{name}</a>)}
      {signedIn && <form action={signOut}><button className="text-button">Sign out</button></form>}
    </nav>
  </aside>
}
