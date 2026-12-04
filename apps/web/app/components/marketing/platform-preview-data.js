// Fictional records shared by the public previews. No account data or service calls.
export const candidate = {
  name: 'Mira Lane',
  skills: ['SQL', 'Tableau', 'Excel', 'Forecasting'],
  years: 3,
  roles: ['Data Analyst', 'Operations Analyst'],
  city: 'Portland',
  versions: ['Analytics · v2', 'Operations · v1'],
}

export const jobs = [
  {
    id: 'reed', mark: 'RF', company: 'Reed & Finch', title: 'Data Analyst', city: 'Portland',
    mode: 'Remote', source: 'Company careers page', skills: ['SQL', 'Tableau', 'Python'], years: 2,
    description: 'Build weekly reporting for a small inventory team and explain why demand changes.',
    version: candidate.versions[0], reason: 'Leads with SQL reporting and Tableau dashboards.',
  },
  {
    id: 'ember', mark: 'EF', company: 'Emberfield Studio', title: 'Operations Analyst', city: 'Portland',
    mode: 'Hybrid', source: 'Recruiter referral', skills: ['Excel', 'Forecasting'], years: 3,
    description: 'Forecast workshop capacity and help team leads plan their next production run.',
    version: candidate.versions[1], reason: 'Highlights forecasting and capacity planning.',
  },
  {
    id: 'north', mark: 'NT', company: 'North Tern Works', title: 'Product Analyst', city: 'Boston',
    mode: 'On-site', source: 'Job board listing', skills: ['SQL', 'Experiment design'], years: 4,
    description: 'Design product experiments and translate usage patterns into testable questions.',
    version: candidate.versions[0], reason: 'Shows relevant SQL work without claiming experiment design.',
  },
]

export const stages = ['Discovered', 'Saved', 'Preparing', 'Applied', 'Interviewing', 'Offer', 'Rejected', 'Withdrawn']

export const records = [
  { id: 'reed', company: jobs[0].company, role: jobs[0].title, stage: 'Interviewing', added: 'Nov 12', applied: 'Nov 15', version: candidate.versions[0], followUp: 'Dec 8', interview: 'Dec 7 · Analyst team', notes: 'Bring the weekly inventory dashboard example.' },
  { id: 'ember', company: jobs[1].company, role: jobs[1].title, stage: 'Saved', added: 'Dec 1', version: candidate.versions[1], followUp: 'Dec 9', notes: 'Ask how many days the team works on site.' },
  { id: 'north', company: jobs[2].company, role: jobs[2].title, stage: 'Discovered', added: 'Dec 2', notes: 'Compare the location with the remote-work preference.' },
  { id: 'alder', company: 'Alder Arc', role: 'Reporting Analyst', stage: 'Applied', added: 'Nov 17', applied: 'Nov 20', version: candidate.versions[0], followUp: 'Dec 10', notes: 'Shared a sample reporting walkthrough.' },
  { id: 'cove', company: 'Cove & Shuttle', role: 'Planning Analyst', stage: 'Rejected', added: 'Nov 3', applied: 'Nov 6', version: candidate.versions[1], notes: 'Team closed the role. No follow-up needed.' },
  { id: 'spire', company: 'Spire Ledger', role: 'Data Coordinator', stage: 'Withdrawn', added: 'Nov 5', applied: 'Nov 9', version: candidate.versions[0], notes: 'Withdrew after confirming the travel schedule.' },
]

export const threads = [
  {
    id: 'reed', from: 'Iris Cole', initials: 'IC', company: jobs[0].company, role: jobs[0].title,
    subject: 'Time to meet the analyst team?', type: 'Interview invitation', date: 'Dec 3',
    body: 'Hi Mira, could you meet our analysts on Monday? We’d love to hear how you built your weekly inventory report.',
    reply: 'Thanks, Iris. What time and time zone did you have in mind for Monday? I can bring the inventory reporting example.',
    reminder: 'Dec 4 · Confirm a time',
  },
  {
    id: 'ember', from: 'Cal Rivers', initials: 'CR', company: jobs[1].company, role: jobs[1].title,
    subject: 'A note on the hybrid schedule', type: 'Role details', date: 'Dec 2',
    body: 'Hi Mira, the operations team meets in Portland twice a week. Would you like the full role outline?',
    reply: 'Thanks for clarifying, Cal. Please share the outline and which days the team usually meets.',
    reminder: 'Dec 7 · Check for role outline',
  },
]
