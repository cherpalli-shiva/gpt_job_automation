// Public product pages exist independently of provisioned workspace routes.
function product(slug, name, stage, icon, description, overrides = {}) {
  return {
    id: slug, slug, name, stage, icon, description, category: 'Career',
    status: 'coming-soon', route: null, requiredPlan: null, featureFlag: null,
    ...overrides,
  }
}

export const services = [
  product('job-discovery', 'Job Discovery', 'Discover', 'search',
    'Narrow a list of roles to opportunities that fit your search.'),
  product('job-matching', 'Job Matching', 'Match', 'spark',
    'Compare role requirements with the experience you can support.'),
  product('resume-enhancer', 'Resume Enhancer', 'Tailor', 'document',
    'Tailor a resume to one role and export the version you approve.', {
      status: 'development', route: '/dashboard/resume-enhancer',
      requiredPlan: 'free', featureFlag: 'RESUME_ENHANCER_ENABLED',
    }),
  product('job-application-automation', 'Job Application Automation', 'Prepare', 'settings',
    'Review a prepared application before deciding what to submit.', { aliases: ['job-automation'] }),
  product('application-tracker', 'Application Tracker', 'Track', 'grid',
    'Keep each application’s stage and next action in view.'),
  product('recruiter-communication-assistant', 'Recruiter Communication Assistant', 'Follow up', 'mail',
    'Prepare a recruiter reply in the context of your conversation.', { aliases: ['email-automation'] }),
]

export function servicePath(service) {
  return `/services/${service.slug}`
}

export function enabled(service) {
  return Boolean(service.route && process.env[service.featureFlag] !== 'false')
}

export function productStatus(service, workspaceEnabled = enabled(service)) {
  return workspaceEnabled ? 'Workspace preview' : service.route ? 'Demo only' : 'Planned'
}
