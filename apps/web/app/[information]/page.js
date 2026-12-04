import { notFound } from 'next/navigation'
import { publicPages } from '../../lib/marketing-content'
import { pageMetadata } from '../../lib/public-metadata'
import { MarketingPage } from '../components/marketing/content-sections'

export const dynamicParams = false

function lookupPage(slug) {
  if (!Object.hasOwn(publicPages, slug)) notFound()
  return publicPages[slug]
}

export function generateStaticParams() {
  return Object.keys(publicPages).map(information => ({ information }))
}

export async function generateMetadata({ params }) {
  const { information } = await params
  const { title, description, noindex } = lookupPage(information)
  return pageMetadata(`/${information}`, title, description, { noindex })
}

export default async function Information({ params }) {
  const { information } = await params
  return <MarketingPage slug={information} page={lookupPage(information)} />
}
