const paths = {
  outward: 'M6 18 18 6 M6 6h12v12',
  home: 'm3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  document: 'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h8',
  spark: 'M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z',
  settings: 'M4 6h7m4 0h5M4 12h3m4 0h9M4 18h11m4 0h1 M11 4v4 M7 10v4 M15 16v4',
  shield: 'M12 22c5-2 8-5 8-10V5l-8-3-8 3v7c0 5 3 8 8 10z M9 12l2 2 4-4',
  search: 'M16 16l5 5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z',
  check: 'm5 12 4 4L19 6',
  upload: 'M12 16V4 M7 9l5-5 5 5 M4 17v3h16v-3',
  download: 'M12 4v12 M7 11l5 5 5-5 M4 17v3h16v-3',
  mail: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M3 7l9 6 9-6',
}

export default function Icon({ name }) {
  return <svg className="site-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={paths[name]} />
  </svg>
}
