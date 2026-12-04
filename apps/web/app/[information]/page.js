import { notFound } from 'next/navigation'

const pages = {
  features: ['Features', 'Compare documented experience with target requirements, review imported sections, and export saved versions as PDF or DOCX.'],
  'how-it-works': ['How it works', 'Import a text-readable PDF or DOCX. Review its extracted content, then save the target job and its required and preferred phrases. Compare a saved version and export the version you want to use.'],
  pricing: ['Pricing', 'Pricing and plan limits are being finalized. This environment does not accept payments.'],
  about: ['About ApplyRix', 'ApplyRix brings career tools into one workspace. Its first service helps you tailor a resume using your existing experience.'],
  contact: ['Contact', 'Support contact details will be published before the public launch.'],
  privacy: ['Privacy', 'Development environment. Use synthetic documents. A public privacy notice and retention policy are pending review.'],
  terms: ['Terms', 'Development environment. Public terms have not been issued.'],
}

export function generateStaticParams() {
  return Object.keys(pages).map(information => ({ information }))
}

export default async function Information({ params }) {
  const { information } = await params
  if (!Object.hasOwn(pages, information)) notFound()
  const [heading, content] = pages[information]
  return <><header><a className="brand" href="/">◈ ApplyRix</a><nav><a href="/services">Services</a><a href="/login">Sign in</a></nav></header><main><h1>{heading}</h1><p>{content}</p></main></>
}
