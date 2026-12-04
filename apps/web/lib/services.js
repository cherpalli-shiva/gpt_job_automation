const planned = (slug, name, description, icon, preview = false) => ({
  id: slug, slug, name, description, category: 'Career', icon, status: 'coming-soon',
  requiredPlan: null, route: null, featureFlag: null, preview,
})

export const services = [
  planned('job-discovery', 'Job Discovery', 'Find roles that fit your location, working style and career interests.', 'search'),
  planned('job-matching', 'Job Matching', 'See where your experience fits a role and which requirements need a closer look.', 'grid'),
  {
    id: 'resume-enhancer', slug: 'resume-enhancer', name: 'Resume Enhancer',
    description: 'Tailor a copy of your resume to a role using evidence you approve.',
    category: 'Career', icon: 'document', status: 'development', requiredPlan: 'free',
    route: '/dashboard/resume-enhancer', featureFlag: 'RESUME_ENHANCER_ENABLED',
  },
  planned('job-application-automation', 'Job Application Automation', 'Prepare the application, review every answer and approve the submission.', 'briefcase', true),
  planned('application-tracker', 'Application Tracker', 'Follow each opportunity from saved role to interview, offer or close.', 'grid', true),
  planned('recruiter-communication', 'Recruiter Communication Assistant', 'Keep recruiter replies and follow-up drafts alongside each application.', 'mail'),
]

export function enabled(service) {
  return Boolean(service.route && process.env[service.featureFlag] !== 'false')
}
