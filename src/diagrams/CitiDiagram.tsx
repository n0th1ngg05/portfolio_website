import { mix, ramp } from '../lib/motion'

const cars = ['#fff', '#8e8e93', '#d1d1d6', '#fff', '#8e8e93', '#d1d1d6', '#fff', '#8e8e93']

export function CitiDiagram({ p }: { p: number }) {
  const seen = ramp(p, 0.08, 0.3)
  const go = ramp(p, 0.36, 0.7)
  const siren = ramp(p, 0.72, 1)
  const nsGreen = p > 0.34 && p < 0.7
  const ewGreen = p > 0.72
  const seconds = Math.round(mix(15, 42, seen))
  const light = (on: boolean) => (on ? '#32d74b' : '#ff453a')
  const caption =
    p < 0.34 ? 'Eight cars waiting, two on the side road' : p < 0.71 ? 'The longer queue gets the longer green' : 'Ambulance detected, junction cleared'

  return (
    <svg className="clip-art" viewBox="0 0 660 560" role="img" aria-label="A junction. The camera counts the cars, gives the longer queue a longer green light, then clears the way for an ambulance.">
      <path d="M250 0H410V200H660V360H410V560H250V360H0V200H250Z" fill="rgb(255 255 255 / 0.055)" />
      <path d="M330 0V186M330 374V560M0 280H236M424 280H660" stroke="rgb(255 255 255 / 0.22)" strokeWidth="2.5" strokeDasharray="18 14" />
      <path d="M262 196H322M338 364H398" stroke="#fff" strokeWidth="3" />
      <path d="M246 288V348M414 212V272" stroke="#fff" strokeWidth="3" />

      {cars.map((c, i) => {
        const lane = i % 2
        const rank = Math.floor(i / 2)
        const wait = lane ? 392 + rank * 48 : 128 - rank * 48
        const move = ramp(go, rank * 0.08, 0.72 + rank * 0.08) * 720
        const y = lane ? wait - move : wait + move
        const x = lane ? 350 : 274
        return (
          <g key={i}>
            <rect x={x} y={y} width="36" height="40" rx="9" fill={c} />
            <rect x={x - 6} y={y - 5} width="48" height="50" fill="none" stroke="var(--accent)" strokeWidth="2" opacity={seen * (1 - ramp(p, 0.62, 0.7))} />
          </g>
        )
      })}
      {[0, 1].map((i) => {
        const x = i ? 440 - ramp(siren, 0.25, 0.9) * 640 : 188 + ramp(siren, 0, 0.55) * 640
        return <rect key={i} x={x} y={i ? 224 : 300} width="40" height="36" rx="9" fill="#d1d1d6" />
      })}
      <g style={{ transform: `translateX(${mix(-120, 520, siren)}px)` }}>
        <rect x="0" y="294" width="74" height="46" rx="10" fill="#fff" stroke="none" />
        <path d="M37 304V330M24 317H50" stroke="#e5254f" strokeWidth="7" />
        <circle cx="62" cy="299" r="6" className="siren" />
      </g>

      {[[236, 180, nsGreen], [424, 380, nsGreen], [236, 372, ewGreen], [424, 188, ewGreen]].map(([x, y, on], i) => (
        <circle key={i} cx={x as number} cy={y as number} r="8" fill={light(on as boolean)} />
      ))}

      <g transform="translate(550 92)">
        <circle r="66" fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth="6" />
        <circle r="66" fill="none" stroke="var(--accent)" strokeWidth="6" pathLength={60} strokeDasharray={`${p > 0.71 ? 60 : seconds} 60`} transform="rotate(-90)" strokeLinecap="round" />
        <text y="6" className="t-xl mid">{p > 0.71 ? 'Hold' : `${seconds}s`}</text>
        <text y="28" className="t-sm mid dim">{p > 0.71 ? 'main road' : 'green'}</text>
      </g>
      <g transform="translate(16 410)">
        <foreignObject width="216" height="130"><p className="svg-caption">{caption}</p></foreignObject>
      </g>
    </svg>
  )
}
