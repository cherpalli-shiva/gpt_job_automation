import { BrandMark } from './brand'
import Icon from './site-icon'

const cards = [
  ['Resume review', 'Draft ready', 'Review extracted sections'],
  ['Role alignment', 'Compare', 'Check requirements'],
  ['Your progress', 'In review', 'Save when you’re ready'],
]

export default function WorkspacePreview() {
  return <figure className="workspace-preview" id="product-tour" tabIndex={-1}>
    <figcaption className="visually-hidden">Illustrative workspace preview: review extracted resume sections, compare with a target role, and save a version after reviewing it.</figcaption>
    <div className="preview-scene" aria-hidden="true">
      <span className="preview-spark">✳</span>
      <div className="preview-device">
        <div className="preview-rail">
          <BrandMark />
          <span><Icon name="grid" /></span><span><Icon name="document" /></span><span><Icon name="search" /></span>
        </div>
        <div className="preview-screen">
          <div className="preview-topline">Workspace <span>/</span> Overview <strong>Illustrative preview</strong></div>
          <p className="preview-title">Plan your next move <span>✳</span></p>
          <p className="preview-subtitle">A clear view of what comes next.</p>
          <div className="preview-metrics">
            {cards.map(([label, title, caption]) =>
              <div className="preview-card" key={label}>
                <small>{label}</small><strong>{title}</strong><span>{caption}</span>
              </div>
            )}
          </div>
          <div className="preview-panels">
            <div className="preview-card preview-resume">
              <strong>Shape your next draft</strong>
              <p><span><Icon name="document" /></span><b>Sample analyst resume</b></p>
              <div className="preview-progress" />
              <small>Compare · Review · Save</small>
            </div>
            <div className="preview-card preview-next">
              <strong>Next up</strong>
              <div className="preview-ring"><Icon name="check" /></div>
              <small>Review your draft</small>
            </div>
          </div>
        </div>
      </div>
      <div className="preview-note preview-note--top">
        <span><Icon name="spark" /></span><div><strong>Guided comparison</strong><small>Check role requirements</small></div>
      </div>
      <div className="preview-note preview-note--bottom">
        <span><Icon name="check" /></span><div><strong>You’re in control</strong><small>Review before you save</small></div>
      </div>
      <span className="preview-glint">✦</span>
    </div>
  </figure>
}
