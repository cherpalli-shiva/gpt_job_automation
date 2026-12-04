'use client'

import { usePathname } from 'next/navigation'
import { signOut } from '../auth/actions'
import Brand from './brand'
import useMenuDisclosure from './use-menu-disclosure'

const destinations = [
  ['/dashboard', 'Overview', '⌂'],
  ['/services', 'All services', '▦'],
  ['/dashboard/resume-enhancer', 'Resume Studio', '▤'],
  ['/dashboard/resume-enhancer/projects', 'Enhancement projects', '✦'],
]

export default function WorkspaceNav({ signedIn, administrator }) {
  const path = usePathname()
  const { expanded, setExpanded, wrapper, toggle } = useMenuDisclosure()
  const links = signedIn ? [...destinations, ['/dashboard/settings', 'Settings', '⚙']] : destinations.slice(0, 2)
  if (administrator) links.push(['/admin', 'Admin', '◇'])
  const currentLabel = links.find(([url]) => path === url)?.[1] ?? (path === '/dashboard/resume' ? 'Resume comparison' : null)

  return <>
    <aside className="workspace-menu" ref={wrapper}>
      <div className="workspace-menu-inner">
        <div className="workspace-identity">
          <Brand />
          <button type="button" className="menu-toggle" ref={toggle} aria-expanded={expanded} aria-controls="workspace-navigation"
            onClick={() => setExpanded(!expanded)}>Workspace menu <span aria-hidden="true">{expanded ? '−' : '+'}</span></button>
        </div>
        <nav aria-label="Workspace navigation" id="workspace-navigation" data-expanded={expanded}>
          <p className="workspace-menu-label">Your workspace</p>
          {links.map(([url, name, icon]) => <a key={url} href={url} aria-current={path === url ? 'page' : undefined}>
            <span aria-hidden="true">{icon}</span>{name}
          </a>)}
          {signedIn && <form action={signOut}><button className="text-button">Sign out</button></form>}
        </nav>
      </div>
    </aside>
    <div className="workspace-topbar">
      <p>Workspace{currentLabel && <> <span aria-hidden="true">/</span> <strong>{currentLabel}</strong></>}</p>
      <p className="workspace-session" data-signed-in={signedIn}>{signedIn ? 'Signed in' : 'Guest'}</p>
    </div>
  </>
}
