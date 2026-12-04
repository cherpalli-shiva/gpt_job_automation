export const services = [
  {
    id: 'resume-enhancer', slug: 'resume-enhancer', name: 'Resume Enhancer',
    description: 'Compare your resume to a role and prepare a tailored version grounded in your experience.',
    category: 'Career', icon: 'document', status: 'development', requiredPlan: 'free',
    route: '/dashboard/resume-enhancer', featureFlag: 'RESUME_ENHANCER_ENABLED',
  },
  {
    id: 'job-automation', slug: 'job-automation', name: 'Job Automation',
    description: 'Organize your application workflow.', category: 'Career', icon: 'briefcase',
    status: 'coming-soon', requiredPlan: null, route: null, featureFlag: null,
  },
  {
    id: 'email-automation', slug: 'email-automation', name: 'Email Automation',
    description: 'Manage recurring email workflows.', category: 'Productivity', icon: 'mail',
    status: 'coming-soon', requiredPlan: null, route: null, featureFlag: null,
  },
]

export function enabled(service) {
  return Boolean(service.route && process.env[service.featureFlag] !== 'false')
}
