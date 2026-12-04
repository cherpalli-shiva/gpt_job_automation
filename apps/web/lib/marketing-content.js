// Public copy doubles as the source for route discovery and page metadata.
export const links = {
  studio: { href: '/dashboard/resume-enhancer', label: 'Open Resume Studio' },
  projects: { href: '/dashboard/resume-enhancer/projects', label: 'Open tailoring projects' },
  tour: { href: '/product-tour', label: 'Take the product tour' },
  demo: { href: '/demo', label: 'Try the interactive demo' },
  workflow: { href: '/how-it-works', label: 'See how it works' },
  faq: { href: '/faq', label: 'Browse the FAQ' },
  help: { href: '/help', label: 'Open the help center' },
  resources: { href: '/resources', label: 'Browse resources' },
  comparison: { href: '/dashboard/resume', label: 'Try the phrase comparison' },
  reset: { href: '/forgot-password', label: 'Reset your password' },
  settings: { href: '/dashboard/settings', label: 'Open account settings' },
}

export const publicPages = {
  features: {
    title: 'Resume Enhancer Features',
    description: 'See how ApplyRix protects your original resume, shows the evidence behind job alignment, and lets you review and export your edits.',
    eyebrow: 'Resume Enhancer',
    heading: 'Make your most relevant work easier to find.',
    intro: 'See how your resume lines up with a role, then bring the right experience forward. You decide what to change and which version to send.',
    actions: [links.tour, links.demo],
    highlight: { icon: 'document', label: 'The Resume Enhancer', title: 'One original. Room to tailor.', lines: ['Keep your source file', 'See what supports each match', 'Export the version you approve'] },
  },
  'how-it-works': {
    title: 'How It Works',
    description: 'Follow the ApplyRix resume tailoring workflow, from importing a document to reviewing job alignment and exporting a saved version.',
    eyebrow: 'The workflow',
    heading: 'From the resume you have to the one you want to send.',
    intro: 'Start in Resume Studio. When you find a role worth applying to, make a tailoring project from a saved version and work through the evidence one requirement at a time.',
    actions: [{ href: '#workflow', label: 'See the four steps' }, links.tour],
  },
  'product-tour': {
    title: 'Resume Enhancer Product Tour',
    description: 'Walk through the ApplyRix Resume Enhancer with a sample resume, from source review and target alignment to final export.',
    eyebrow: 'Product tour',
    heading: 'Take a tailoring project for a spin.',
    intro: 'Follow a sample resume through the workspace. See where the source comes from, how requirements are matched, and what you can review before you export.',
    actions: [{ href: '#tour', label: 'Start the tour' }, links.demo],
  },
  demo: {
    title: 'Interactive Resume Demo',
    description: 'Use synthetic examples to explore resume alignment and compare evidence-backed bullet rewrites without uploading a document.',
    eyebrow: 'Interactive demo',
    heading: 'Try the decisions you’d make on a real resume.',
    intro: 'Compare sample alignment before and after a rewrite, then see which details in the new wording come from the candidate’s notes. No account or upload needed.',
    actions: [{ href: '#alignment-demo', label: 'See the alignment example' }, { href: '#bullet-demo', label: 'Compare sample bullets' }],
  },
  pricing: {
    title: 'Pricing & Availability',
    description: 'See what you can explore today and what is not yet available. ApplyRix has not published plans or enabled checkout.',
    eyebrow: 'Pricing and availability',
    heading: 'Explore the workflow before plans are announced.',
    intro: 'The tour and demos are open to explore. Subscription prices and plan limits have not been published, and ApplyRix does not currently accept payments.',
    actions: [links.demo, { href: '#pricing', label: 'See what’s available' }],
  },
  about: {
    title: 'About ApplyRix',
    description: 'ApplyRix is building a career workspace that starts with transparent, evidence-based resume tailoring.',
    eyebrow: 'About ApplyRix',
    heading: 'A better application starts with work you can stand behind.',
    intro: 'ApplyRix is building a workspace for the parts of a job search that take real judgment. We started with resume tailoring: making it easier to explain what you’ve already done in terms that matter to the role.',
    actions: [{ href: '/services', label: 'Explore the service catalog' }, links.workflow],
  },
  contact: {
    title: 'Contact & Support Availability',
    description: 'Check the current status of ApplyRix support and find self-service paths for account access, imports, and resume projects.',
    eyebrow: 'Contact',
    heading: 'Start with the quickest way to get unstuck.',
    intro: 'ApplyRix does not currently have a configured public support channel. These self-service options cover account access, document uploads and the resume workspace.',
    actions: [links.help, links.reset],
  },
  faq: {
    title: 'Frequently Asked Questions',
    description: 'Get answers about ApplyRix document formats, original files, scores, AI suggestions, exports, accounts, and pricing.',
    eyebrow: 'Frequently asked questions',
    heading: 'Know what to expect before you tailor.',
    intro: 'Get answers about bringing in a resume, interpreting alignment, reviewing suggestions, and getting your work out again.',
    actions: [{ href: '#files', label: 'Read the answers' }, links.help],
  },
  help: {
    title: 'Help Center',
    description: 'Troubleshoot ApplyRix account access, resume imports, tailoring projects, and saved-version exports.',
    eyebrow: 'Help center',
    heading: 'Find the next step when you get stuck.',
    intro: 'Use the steps below to get back into your account, check a rejected file, find a saved project, or download the right version.',
    actions: [{ href: '#account-access', label: 'Find a troubleshooting step' }, links.faq],
  },
  resources: {
    title: 'Resume Resources',
    description: 'Find practical ApplyRix guides and examples for planning a resume update, evaluating job requirements, and checking an export.',
    eyebrow: 'Guides and examples',
    heading: 'A practical toolkit for your next application.',
    intro: 'Use these guides to prepare your source resume, make sense of the job description, and check a tailored version before it leaves your hands.',
    actions: [{ href: '#resume-checklist', label: 'Use the resume checklist' }, links.demo],
  },
  blog: {
    title: 'ApplyRix Blog',
    description: 'The ApplyRix editorial hub points you to existing product guides and hands-on examples while the blog has no published posts.',
    eyebrow: 'Editorial hub',
    heading: 'From the ApplyRix desk.',
    intro: 'We haven’t published any blog posts yet. In the meantime, these live guides and examples will help you make progress on your next application.',
    actions: [links.resources, links.help],
    noindex: true,
  },
  privacy: {
    title: 'Privacy Notice Status',
    description: 'ApplyRix has not published a public privacy notice or retention policy. Use synthetic documents in the development environment.',
    eyebrow: 'Privacy · Provisional',
    heading: 'A public privacy notice is pending.',
    intro: 'This is a development environment. The public privacy notice and retention policy have not been published. Use synthetic documents and do not upload real personal information when testing.',
    noindex: true,
  },
  terms: {
    title: 'Terms of Use Status',
    description: 'ApplyRix has not issued public terms of use. This page outlines the current development environment and what is unavailable.',
    eyebrow: 'Terms of use · Provisional',
    heading: 'Public terms have not been issued.',
    intro: 'This page describes the development environment. It does not contain published terms of use or offer a paid subscription.',
    noindex: true,
  },
}

export const workflowSteps = [
  {
    icon: 'upload',
    label: 'Source',
    title: 'Import and review',
    description: 'Upload a text-readable PDF or DOCX up to 5 MiB. Check the extracted sections and save a version before you tailor.',
    detail: 'Keep a copy of the source file. Studio also keeps your original separately, so edits or a history restore don’t overwrite it.',
  },
  {
    icon: 'search',
    label: 'Target',
    title: 'Add the role',
    description: 'Start a tailoring project from your saved version. Confirm the source evidence, then add a job description and review its requirements.',
    detail: 'Read the full requirement. A tool name by itself doesn’t prove the years of experience, level of responsibility, or qualification that the role asks for.',
  },
  {
    icon: 'shield',
    label: 'Review',
    title: 'Check the evidence',
    description: 'Inspect the lines behind each match. Confirm relevant context you can stand behind, and accept or reject proposed wording.',
    detail: 'Leave gaps visible when you don’t have evidence. If AI suggestions are configured, review those too; making the final decision is still your job.',
  },
  {
    icon: 'document',
    label: 'Export',
    title: 'Save and download',
    description: 'Save the changes you accepted and download that version as a PDF or DOCX. Open the export before you send it.',
    detail: 'Exports use the supported ApplyRix template. Your original layout is not reproduced, and the original upload remains separate.',
  },
]

export const featureShowcases = [
  {
    id: 'source',
    label: 'Source & versions',
    title: 'Keep your original. Make room for a different version.',
    description: 'Studio pulls text into sections you can review and edit. Keep a clean starting point and start separate tailoring projects for different roles.',
    points: ['Import text-readable PDF or DOCX documents up to 5 MiB.', 'Download the original separately or restore history as a new version.'],
    link: links.workflow,
  },
  {
    id: 'alignment',
    label: 'Role alignment',
    title: 'Find the proof behind each match.',
    description: 'Review job requirements next to the lines that support them. See where the evidence is partial or missing before deciding what deserves space on the page.',
    points: ['Confirm additional context only when it’s true and relevant.', 'Use alignment as a review aid, not an official ATS score or hiring prediction.'],
    link: { href: '/demo#alignment-demo', label: 'Try the alignment example' },
  },
  {
    id: 'review',
    label: 'Review & export',
    title: 'Sharpen the wording without stretching the facts.',
    description: 'Compare the original line with a proposed change, check what supports it, and keep only the changes you’re comfortable explaining in an interview.',
    points: ['Review every change, including optional AI suggestions when configured.', 'Save and export the version you approve as a PDF or DOCX.'],
    link: { href: '/demo#bullet-demo', label: 'Compare sample rewrites' },
  },
]

export const faqGroups = [
  {
    id: 'files',
    title: 'Files and versions',
    items: [
      { question: 'How does ApplyRix work?', answer: 'Import or select a resume, save a reviewed version, and start a project for a target job. Inspect the evidence, review suggested wording, and export a version you approve.', link: links.workflow },
      { question: 'Which files can I import?', answer: 'Text-readable PDF and DOCX files up to 5 MiB. Scanned PDFs with no selectable text need to be converted to a text-readable file first; Studio does not perform OCR.', link: { href: '/help#imports', label: 'Troubleshoot an import' } },
      { question: 'Do edits change my original resume?', answer: 'No. The original upload is stored separately from your saved edits. Restoring a historical version creates a new version and leaves the original intact.' },
      { question: 'Can I export a tailored copy?', answer: 'Yes. Save the version you want first, then download it as a PDF or DOCX. Exports use the ApplyRix template and don’t preserve the layout of the original document.', link: { href: '/help#exports', label: 'Get export help' } },
    ],
  },
  {
    id: 'matching',
    title: 'Alignment and suggestions',
    items: [
      { question: 'Is ApplyRix alignment an official ATS score?', answer: 'No. Alignment describes the evidence ApplyRix can connect to a specific set of requirements. It is not an employer’s ATS result, and there is no guaranteed score, screening result, or interview.' },
      { question: 'How are alignment scores calculated?', answer: 'An enhancement project scores requirements within each group. Direct evidence earns one point, partial earns half, and transferable earns a quarter. Missing or unconfirmed evidence earns zero. The Studio phrase comparison uses its own exact and transferable match rules.' },
      { question: 'What if a requirement has no match?', answer: 'Check the exact requirement and its source lines. If you have relevant experience that isn’t listed, you can explain it and explicitly confirm it as project evidence. Otherwise, leave the gap as it is.' },
      { question: 'Does ApplyRix need AI to tailor a resume?', answer: 'No. Core comparison and rules-based suggestions work without AI. AI-assisted operations are only available where configured and still require your review before inclusion in your resume.' },
      { question: 'Can I approve or reject individual changes?', answer: 'Yes. Compare the original with the proposed wording and inspect the supporting evidence. Only accepted changes appear in the tailored preview. Verify any AI-assisted suggestion against your actual work before saving it.' },
    ],
  },
  {
    id: 'access',
    title: 'Access, payments and support',
    items: [
      { question: 'Can I try the product before opening an account?', answer: 'Yes. The public tour and interactive demos use sample content and don’t need an account or a resume upload. The saved Resume Studio workflow requires sign-in and configured account and storage services.', link: links.demo },
      { question: 'Can I buy a plan now?', answer: 'No. Plans, prices, and limits have not been published. ApplyRix does not currently accept payments.', link: { href: '/pricing', label: 'Check pricing and availability' } },
      { question: 'Who can access my saved resume?', answer: 'In a configured workspace, saved resume access is scoped to the signed-in owner. The public demo doesn’t accept uploads. The privacy notice and retention policy are still pending; use synthetic documents on development previews.', link: { href: '/privacy', label: 'See the privacy notice status' } },
      { question: 'How do I manage my account?', answer: 'Manage your display name and review the account deletion workflow in Settings. Use password recovery from the sign-in page if needed.', link: links.settings },
      { question: 'Where can I get support?', answer: 'No public support channel is configured. The help center has self-service steps for account access, imports, saved projects, and exports.', link: links.help },
    ],
  },
]

export const featuredFAQs = [
  ...faqGroups[0].items,
  ...faqGroups[1].items.filter(({ question }) => !question.includes('official ATS')),
  ...faqGroups[2].items.filter(({ question }) => question.includes('saved resume') || question.includes('manage my account')),
]

export const helpTopics = [
  {
    id: 'account-access', icon: 'shield', title: 'Get back into your account',
    steps: ['Use the same email address you signed up with. If email verification is enabled, complete it before signing in.', 'Use password reset if you’ve forgotten your password. Check spam or junk for the recovery email.', 'If the app says account access is unavailable, the deployment may not have an account provider configured. The public demos still work.'],
    link: links.reset,
  },
  {
    id: 'imports', icon: 'upload', title: 'Fix a resume import',
    steps: ['Check that the file is a PDF or DOCX and no larger than 5 MiB.', 'Try selecting and copying text in the original document. If it’s an image-only scan, re-export the source as a text-readable file.', 'After import, check the text and section order against the original. Correct any misplaced or missing content before you save a version.'],
    link: links.studio,
  },
  {
    id: 'projects', icon: 'search', title: 'Find a resume or tailoring project',
    steps: ['Sign in to the account that created the resume. Open Studio for the original and your resume version history.', 'Open the tailoring project list for job-specific work. Search by project name and check the archive filter if it’s missing.', 'If you haven’t created a project yet, open a saved resume version in Studio and choose “Tailor this saved version for a job.”'],
    link: links.projects,
  },
  {
    id: 'exports', icon: 'document', title: 'Download the right version',
    steps: ['Save the edits or accepted changes you want to keep. Compare your selection against the preview before exporting.', 'Choose PDF or DOCX on the saved version you want. Exported layout uses the ApplyRix template.', 'Open the downloaded file and check that all sections are readable and that your contact details and claims are accurate.'],
    link: links.studio,
  },
]

export const resumeChecklist = [
  { title: 'Prepare a clean source.', description: 'Choose a text-readable file. Check dates, role titles, section order and line breaks after import.' },
  { title: 'Read the whole requirement.', description: 'Separate essentials from preferences. Keep details like years of experience and required qualifications in view.' },
  { title: 'Check the source of every claim.', description: 'Confirm the evidence yourself. A related task can show a transferable skill without being a direct match.' },
  { title: 'Open the exported file.', description: 'Review sections, formatting and contact details, then make sure you can explain each bullet in an interview.' },
]
