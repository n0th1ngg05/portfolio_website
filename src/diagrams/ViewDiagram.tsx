import { mix, ramp } from '../lib/motion'

const kinds = [
  { name: 'People', color: 'var(--accent)' },
  { name: 'Vehicles', color: '#e5e5ea' },
  { name: 'Rest', color: '#2c2c2e' },
]

function Person({ x, y, s, hot, label }: { x: number; y: number; s: number; hot?: boolean; label: string }) {
  const c = hot ? 'var(--accent)' : '#fff'
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cy="-46" r="9" fill="#fff" />
      <path d="M-11 0L-7 -34H7L11 0H3L0 -16L-3 0Z" fill="#fff" />
      <rect x="-20" y="-62" width="40" height="70" fill="none" stroke={c} strokeWidth="2.5" />
      <rect x="-21" y="-82" width={label.length * 7.4 + 12} height="20" fill={c} />
      <text x="-15" y="-67" className="t-xs on">{label}</text>
    </g>
  )
}

export function ViewDiagram({ p }: { p: number }) {
  const walk = ramp(p, 0.1, 0.85)
  const crossed = walk > 0.62
  const x = mix(560, 250, walk)
  const y = mix(214, 330, walk)
  const frame = Math.floor(p * 26)
  return (
    <svg viewBox="0 0 660 560" role="img" aria-label="A camera feed where a person crosses a virtual fence and triggers an alert. Below it, frames take turns looking for people, vehicles, then resting.">
      <defs><clipPath id="feed"><rect width="660" height="396" rx="18" /></clipPath></defs>
      <g clipPath="url(#feed)">
        <rect width="660" height="396" fill="#0b0b0d" />
        <path d="M0 150C120 96 210 130 320 108S540 70 660 122V396H0Z" fill="#131316" />
        <path d="M0 218C160 176 300 226 430 186S600 170 660 186V396H0Z" fill="#1c1c20" />
        <path d="M0 336L252 176L372 176L300 396H0Z" fill="var(--accent)" opacity={crossed ? 0.34 : 0.1} />
        <path d="M300 396L372 176" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="12 9" className="fence" />
        <g transform={`translate(${mix(470, 520, walk)} 322)`}>
          <path d="M-52 0V-24H-20L-8 -42H34L46 -24V0Z" fill="#fff" />
          <circle cx="-30" r="10" fill="#fff" stroke="#1c1c20" strokeWidth="3" /><circle cx="26" r="10" fill="#fff" stroke="#1c1c20" strokeWidth="3" />
          <rect x="-62" y="-52" width="118" height="68" fill="none" stroke="#fff" strokeWidth="2.5" />
          <rect x="-63" y="-72" width="62" height="20" fill="#fff" /><text x="-57" y="-57" className="t-xs on">Vehicle</text>
        </g>
        <Person x={150} y={262} s={0.9} label="Patrol" />
        <Person x={x} y={y} s={mix(0.8, 1.35, walk)} hot={crossed} label={crossed ? 'Crossed' : 'Person'} />
      </g>
      <g style={{ opacity: ramp(p, 0.55, 0.64), transform: `translateY(${(1 - ramp(p, 0.55, 0.64)) * -16}px)` }}>
        <rect x="20" y="20" width="276" height="50" rx="25" fill="var(--accent)" />
        <text x="44" y="51" className="t-md on">Fence crossed, alert sent</text>
      </g>

      {Array.from({ length: 12 }, (_, i) => {
        const n = frame + i
        return <rect key={i} x={i * 55.6} y="424" width="48" height="58" rx="7" fill={kinds[n % 3].color} stroke={i === 5 ? '#fff' : 'none'} strokeOpacity="0.9" strokeWidth="4" />
      })}
      {kinds.map((k, i) => (
        <g key={k.name} transform={`translate(${i * 130} 520)`}>
          <rect y="-13" width="17" height="17" rx="4" fill={k.color} />
          <text x="26" y="2" className="t-md dim">{k.name}</text>
        </g>
      ))}
    </svg>
  )
}
