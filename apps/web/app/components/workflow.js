const stages = ['Upload', 'Review', 'Job description', 'Analysis', 'Clarifications', 'Enhance', 'Compare', 'Export']

export default function Workflow({ current }) {
  return <ol className="workflow" aria-label="Resume tailoring progress">
    {stages.map((stage, index) => <li key={stage} aria-current={current === stage ? 'step' : undefined}>
      <span aria-hidden="true">{index + 1}</span>{stage}</li>)}
  </ol>
}
