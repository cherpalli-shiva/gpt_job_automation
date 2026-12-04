export function BrandMark() {
  return <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <path d="M2 25 14 5h6l-4.1 7L8 25Z" />
    <path d="M19.5 10 30 25h-6.5l-4.4-6.5-2.2 3.7h-5.3Z" />
  </svg>
}

export default function Brand() {
  return <a className="brand" href="/">
    <BrandMark />
    <span className="brand-name">Apply<span>Rix</span></span>
  </a>
}
