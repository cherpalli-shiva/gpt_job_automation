import Brand from '../brand'
import { servicePath, services } from '../../../lib/services'

const groups = [
  ['Products', services.map(service => [servicePath(service), service.name])],
  ['Platform', [['/services', 'Services'], ['/features', 'Features'], ['/how-it-works', 'How It Works'],
    ['/product-tour', 'Product Tour'], ['/demo', 'Sample demos'], ['/pricing', 'Pricing']]],
  ['Resources', [['/help', 'Help Center'], ['/faq', 'FAQ'], ['/resources', 'Resources'], ['/blog', 'Blog']]],
  ['Company', [['/about', 'About'], ['/contact', 'Contact'], ['/privacy', 'Privacy'], ['/terms', 'Terms']]],
]

export default function SiteFooter() {
  return <footer className="mk-footer pn-footer">
    <div className="mk-container">
      <div className="mk-footer-grid">
        <div className="mk-footer-brand">
          <Brand />
          <p>From the first role you discover to your next recruiter conversation.</p>
          <a className="pn-sign-in" href="/login">Sign in <span aria-hidden="true">↗</span></a>
        </div>
        <nav aria-label="Footer">
          {groups.map(([group, links]) => <div key={group}>
            <p className="mk-footer-label">{group}</p>
            <ul>{links.map(([href, label]) =>
              <li key={href}><a href={href}>{label}</a></li>)}</ul>
          </div>)}
        </nav>
      </div>
      <p className="mk-footer-copyright">© {new Date().getUTCFullYear()} ApplyRix</p>
    </div>
  </footer>
}
