'use client'

import { usePathname } from 'next/navigation'
import { signOut } from '../auth/actions'
import { careerPath, careerServices } from '../../lib/career'
import Brand from './brand'
import Icon from './site-icon'
import useMenuDisclosure from './use-menu-disclosure'

const destinations = [
  ['/dashboard', 'Overview', 'home'],
  ['/services', 'All services', 'grid'],
  ['/dashboard/resume-enhancer', 'Resume Enhancer', 'spark'],
  ['/dashboard/resume-enhancer/studio', 'Resume Studio', 'document'],
  ['/dashboard/resume-enhancer/projects', 'Enhancement projects', 'spark'],
]

export default function WorkspaceNav({ signedIn, administrator }) {
  const path = usePathname()
  const { expanded, setExpanded, wrapper, toggle } = useMenuDisclosure()
  const links = signedIn ? [
    destinations[0], ['/dashboard/profile', 'Candidate Profile', 'document'],
    ...careerServices.map(service => [careerPath(service), service.name, service.icon]),
    ...destinations.slice(1), ['/dashboard/settings', 'Settings', 'settings'],
  ] : destinations.slice(0, 2)
  if (administrator) links.push(['/admin', 'Admin', 'shield'])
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
            <Icon name={icon} />{name}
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
