import { redirect } from 'next/navigation'
import { authClient } from '../../lib/auth'
import { enabled, services } from '../../lib/services'

export default async function Dashboard() {
  const client = await authClient({ readOnly: true })
  const user = client ? (await client.auth.getUser()).data.user : null
  if (client && !user) redirect('/login')
  return (
    <>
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
