import { redirect } from 'next/navigation'
import { authClient } from '../../../lib/auth'
import { profileDestination } from '../../../lib/career'
import CareerWizard from './wizard'
import './career.css'

export default async function CandidateProfile({ searchParams }) {
  const { next } = await searchParams
  const destination = profileDestination(next)
  const client = await authClient({ readOnly: true })
  if (!(await client?.auth.getUser())?.data.user) {
    const path = '/dashboard/profile' + (destination === '/dashboard' ? '' : '?next=' + encodeURIComponent(destination))
    redirect('/login?next=' + encodeURIComponent(path))
  }
  return <main id="main-content" className="career-profile">
    <header className="career-heading">
      <p className="eyebrow">Career workspace</p>
      <h1>Candidate Profile</h1>
      <p>Review your background and preferences once, then reuse the profile across ApplyRix.</p>
    </header>
    <CareerWizard destination={destination} />
  </main>
}
