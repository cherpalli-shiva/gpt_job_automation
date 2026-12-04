import { productStatus, services } from '../../lib/services'

export function ProductBreadcrumb({ service }) {
  return <nav className="sc-breadcrumb" aria-label="Breadcrumb">
    <a href="/services">All services</a>
    <span aria-hidden="true">/</span>
    <span aria-current="page">{service.name}</span>
  </nav>
}

export function ProductLabel({ service }) {
  const index = services.findIndex(entry => entry.id === service.id) + 1
  return <p className="mk-eyebrow sc-product-label">
    <span>{`0${index} / ${service.stage}`}</span>
    <span className="sc-status">{productStatus(service)}</span>
  </p>
}
