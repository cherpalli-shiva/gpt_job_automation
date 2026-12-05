import { redirect } from 'next/navigation'
import { authClient } from '../../lib/auth'
import { careerPath, careerServices } from '../../lib/career'
import { careerQuery } from '../../lib/career-server'
import { enabled, services } from '../../lib/services'

export default async function Dashboard() {
  const client = await authClient({ readOnly: true })
  const user = client ? (await client.auth.getUser()).data.user : null
  if (client && !user) redirect('/login')
  const profile = user ? await careerQuery('/status') : null
  const professional = profile?.approved_revision ? await careerQuery('/professional') : null
  return (
    <>
      <main>
        <p className="eyebrow">WORKSPACE</p>
        <h1>Your services</h1>
        {!client && <p>Account access is unavailable here. Explore the fictional Resume Enhancer walkthrough.</p>}
        {user && <section aria-label="Career overview">
          <div className="cards">
            <article><h2>Candidate Profile</h2>
              <p>{profile?.approved_revision ? 'Your candidate profile is approved.' : profile ? `Profile completion ${profile.completion.percent}%` : 'Profile status is temporarily unavailable.'}</p>
              {profile?.approved_revision && profile.has_draft && <p>Draft edits are ready to review.</p>}
              <a className="button" href="/dashboard/profile">{profile?.approved_revision ? 'Edit candidate profile' : 'Set up candidate profile'}</a>
            </article>
            <article><h2>Target roles and preferences</h2>
              {professional ? <><p>{professional.target_roles.join(', ')}</p>
                <p>{[professional.market === 'US' ? 'United States' : 'India', ...professional.work_modes,
                  ...professional.locations.map(place => [place.city, place.state].filter(Boolean).join(', '))].filter(Boolean).join(' · ')}</p></>
                : <p>Choose the jobs and locations you want to consider in your profile.</p>}
              <a href={careerPath(careerServices[0])}>Open Job Discovery</a>
            </article>
          </div>
        </section>}
        <section className="cards" aria-label="Services">
          {services.filter(enabled).map(service => <article key={service.id}><h2>{service.name}</h2><p>{service.description}</p>
            <a href={user ? service.route : '/demo'}>{user ? 'Open service' : 'Explore the sample walkthrough'} →</a>
          </article>)}
        </section>
        {user && <section aria-label="Planned career services">
          <h2>Career services</h2>
          <div className="cards">{careerServices.map(service => <article key={service.slug}>
            <p className="eyebrow">Planned</p><h3><a href={careerPath(service)}>{service.name}</a></h3><p>{service.detail}</p>
          </article>)}</div>
        </section>}
      </main>
    </>
  )
}
