import { redirect } from 'next/navigation'
import { authClient } from '../../lib/auth'
import { enabled, services } from '../../lib/services'
import { signOut } from '../auth/actions'

export default async function Dashboard() {
  const client = await authClient({ readOnly: true })
  const user = client ? (await client.auth.getUser()).data.user : null
  if (client && !user) redirect('/login')
  return (
    <>
      <header><a className="brand" href="/">◈ ApplyRix</a><nav><a href="/services">All services</a>{user && <><a href="/dashboard/settings">Settings</a>{user.app_metadata?.platform_role === "administrator" && <a href="/admin">Admin</a>}<form action={signOut}><button>Sign out</button></form></>}</nav></header>
      <main>
        <p className="eyebrow">WORKSPACE</p>
        <h1>Your services</h1>
        {!client && <p>Account access is unavailable here. Use the comparison tool with sample text.</p>}
        <section className="cards" aria-label="Services">
          {services.filter(enabled).map(service => <article key={service.id}><h2>{service.name}</h2><p>{service.description}</p>
            <a href={user ? service.route : '/dashboard/resume'}>{user ? 'Open service' : 'Compare phrases with sample text'} →</a>
          </article>)}
        </section>
      </main>
    </>
  )
}
