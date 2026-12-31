/** The gold contact plate. Drawn, so it stays sharp at every size. */
export function CardChip() {
  return (
    <svg className="bank-card-chip" viewBox="0 0 52 40" aria-hidden="true">
      <defs>
        <linearGradient id="chip-metal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbeec4" />
          <stop offset="0.35" stopColor="#d9b866" />
          <stop offset="0.6" stopColor="#f3dfa3" />
          <stop offset="1" stopColor="#ab8436" />
        </linearGradient>
      </defs>
      <rect x="0.5" y="0.5" width="51" height="39" rx="6.5" fill="url(#chip-metal)" stroke="#7b5d22" />
      <g fill="none" stroke="#7b5d22" strokeWidth="1.1">
        <path d="M0.5 13.5H17M0.5 26.5H17M35 13.5h16.5M35 26.5h16.5" />
        <path d="M17 0.5V9q0 4.5 4.5 4.5h9Q35 13.5 35 9V0.5M17 39.5V31q0-4.5 4.5-4.5h9Q35 26.5 35 31v8.5" />
        <path d="M17 13.5q-3 6.5 0 13M35 13.5q3 6.5 0 13" />
      </g>
      <path d="M1.5 7a5.5 5.5 0 0 1 5.5-5.5h38" fill="none" stroke="#fff" strokeOpacity="0.7" />
    </svg>
  )
}
