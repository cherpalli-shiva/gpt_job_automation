import { FAQSection } from './content-sections'
import { faqGroups } from '../../../lib/marketing-content'

const platformQuestions = [
  { question: 'What is ApplyRix?', answer: 'ApplyRix is a job search, application preparation and career management workspace. Today you can use Resume Enhancer; the other products are being built and are shown as previews.' },
  { question: 'Which services are available?', answer: 'Resume Enhancer is available today in a private workspace when account and storage services are configured. Job Discovery, Job Matching, Job Application Automation, Application Tracker and the Recruiter Communication Assistant are planned and shown as interactive previews.' },
  { question: 'How does job application automation work?', answer: 'The planned workflow prepares a consistent application from a discovered role and selected resume, then pauses for your review. It is designed to submit only through supported integrations you authorize, and never bypass CAPTCHA or site restrictions.' },
  { question: 'Can I review applications before submission?', answer: 'Yes. Review is a required step in the design: you inspect the answers, resume version and any confirmation details before approving. Nothing is submitted from the public previews.' },
  { question: 'How does job tracking work?', answer: 'The planned Tracker keeps each application’s company, status, date, resume version, follow-up and notes in one record. The homepage preview is a fictional example, not live tracking.' },
  { question: 'Can I use Resume Enhancer independently?', answer: 'Yes. You can open a tailoring project from a saved version, work on one role at a time, and export a tailored PDF or DOCX.' },
  { question: 'How is personal information protected?', answer: 'In a configured workspace, saved resumes are scoped to your signed-in account. The public demos use synthetic data only. ApplyRix’s full public privacy notice is still pending; use synthetic documents on development previews.' },
  { question: 'What services are coming next?', answer: 'Job Discovery, Job Matching and Application Tracker are being developed next. Automation and recruiter assistance will follow as user-controlled, reviewed workflows.' },
]

export default function PlatformFAQ() {
  return <FAQSection eyebrow="Platform FAQ" heading="Questions about the whole workspace." intro="What ApplyRix is, what works today, and what is planned." items={platformQuestions} actions={[{ href: '/faq', label: 'More FAQs' }]} />
}
