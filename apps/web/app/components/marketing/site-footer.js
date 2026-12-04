import Brand from '../brand'
import { enabled, services } from '../../../lib/services'

const groups = [
  ['Product', [
    ['/services', 'Services'], ['/services/resume-enhancer', 'Resume Enhancer'],
    ['/services/job-application-automation', 'Application Automation'], ['/services/application-tracker', 'Application Tracker'], ['/features', 'Features'], ['/product-tour', 'Product Tour'], ['/pricing', 'Pricing'],
  ]],
  ['Company', [['/about', 'About'], ['/contact', 'Contact']]],
  ['Resources', [['/help', 'Help Center'], ['/faq', 'FAQ'], ['/resources', 'Resources'], ['/blog', 'Blog']]],
  ['Legal', [['/privacy', 'Privacy'], ['/terms', 'Terms']]],
]

export default function SiteFooter() {
  const resumeEnabled = enabled(services.find(service => service.id === 'resume-enhancer'))
  return <footer className="mk-footer">
    <div className="mk-container">
      <div className="mk-footer-grid">
        <div className="mk-footer-brand">
          <Brand />
          <p>Tools for a more deliberate job search. Start with the experience you already have.</p>
        </div>
        <nav aria-label="Footer">
          {groups.map(([group, links]) => <div key={group}>
            <p className="mk-footer-label">{group}</p>
            <ul>{links.filter(([href]) => resumeEnabled || href !== '/services/resume-enhancer').map(([href, label]) =>
              <li key={href}><a href={href}>{label}</a></li>)}</ul>
          </div>)}
        </nav>
      </div>
      <p className="mk-footer-copyright">© {new Date().getUTCFullYear()} ApplyRix</p>
    </div>
  </footer>
}
