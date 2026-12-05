export const careerServices = [
  { slug: 'job-discovery', name: 'Job Discovery', icon: 'search', onboarding: true,
    detail: 'Use your target roles and job preferences to prepare for opportunity search.' },
  { slug: 'job-matching', name: 'Job Matches', icon: 'spark',
    detail: 'Compare opportunities against your approved professional background when matching is available.' },
  { slug: 'saved-jobs', name: 'Saved Jobs', icon: 'document',
    detail: 'Keep opportunities you want to revisit once job saving is available.' },
  { slug: 'application-tracker', name: 'Application Tracker', icon: 'grid',
    detail: 'Organize applications, interviews and follow-ups when tracking is available.' },
  { slug: 'job-application-automation', name: 'Application Automation', icon: 'settings', onboarding: true,
    detail: 'Prepare the shared profile you can review before any future application submission.' },
  { slug: 'recruiter-assistant', name: 'Recruiter Assistant', icon: 'mail',
    detail: 'Prepare recruiter correspondence with your career context when this service is available.' },
]

export function careerPath(service) {
  return '/dashboard/career/' + service.slug
}

export function profileDestination(value) {
  return careerServices.some(service => careerPath(service) === value) ? value : '/dashboard'
}
