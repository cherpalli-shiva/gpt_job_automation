import { notFound, redirect } from 'next/navigation'
import { authClient } from '../../../../lib/auth'
import { careerPath, careerServices } from '../../../../lib/career'
import { careerQuery } from '../../../../lib/career-server'

export default async function CareerService({ params }) {
  const { service: slug } = await params
  const service = careerServices.find(item => item.slug === slug)
  if (!service) notFound()
  const path = careerPath(service)
  const client = await authClient({ readOnly: true })
  if (!(await client?.auth.getUser())?.data.user) redirect('/login?next=' + encodeURIComponent(path))
  const status = await careerQuery('/status')
  const profileUrl = '/dashboard/profile?next=' + encodeURIComponent(path)
  if (service.onboarding && status && !status.approved_revision) redirect(profileUrl)
  return <main id="main-content">
    <p className="eyebrow">Career workspace</p>
    <h1>{service.name}</h1>
    <div className="cards"><article>
      <p className="eyebrow">Planned</p>
      <h2>{service.name} is being prepared</h2>
      <p>{service.detail}</p>
      {status?.approved_revision
        ? <p role="status">Your shared candidate profile is ready.</p>
        : <p>{status ? 'Set up your shared candidate profile when you are ready.' : 'Profile status is temporarily unavailable.'}</p>}
      <a className="button" href={profileUrl}>{status?.approved_revision ? 'Review candidate profile' : 'Open candidate profile'}</a>
    </article></div>
  </main>
}
