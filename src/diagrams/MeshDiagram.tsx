import { ramp } from '../lib/motion'

const pools = [
  { color: 'var(--accent)', nodes: [[70, 318], [196, 286], [252, 404], [130, 456]] },
  { color: 'var(--accent)', nodes: [[430, 290], [570, 322], [594, 446], [446, 430]] },
]
const server = [330, 78]

export function MeshDiagram({ p }: { p: number }) {
  const off = ramp(p, 0.24, 0.34) * (1 - ramp(p, 0.74, 0.82))
  const pool = ramp(p, 0.34, 0.5) * (1 - ramp(p, 0.8, 0.9) * 0.75)
  const sync = ramp(p, 0.8, 1)
  const blocks = Math.floor(ramp(p, 0.44, 0.72) * 4.99)
  const text =
    p < 0.26 ? 'Server reachable. It settles every payment.' : p < 0.76 ? 'Server lost. Nearby nodes form pools and keep going.' : 'Server back. Each pool syncs its ledger.'

  return (
    <svg viewBox="0 0 660 560" role="img" aria-label="Nodes linked to a central server. The server drops, the nodes form two local pools with their own ledgers, then sync when it returns.">
      {pools.map((g, gi) => (
        <g key={gi}>
          <path d={`M${g.nodes.map((n) => n.join(' ')).join('L')}Z`} fill={g.color} stroke={g.color} strokeWidth="92" strokeLinejoin="round" opacity={pool * 0.16} />
          {g.nodes.map(([x, y], i) => {
            const d = `M${server[0]} ${server[1]}L${x} ${y}`
            const [nx, ny] = g.nodes[(i + 1) % 4]
            return (
              <g key={i}>
                <path d={d} className="ink" opacity={1 - off} />
                {off < 0.05 && <circle r="4.5" className="packet glow" fill="var(--pale)" style={{ offsetPath: `path("${d}")`, animationDelay: `${-(i + gi * 4) * 0.37}s`, animationDirection: p > 0.76 ? 'reverse' : 'normal' }} />}
                <path d={`M${x} ${y}L${nx} ${ny}`} className="ink" opacity={pool} />
              </g>
            )
          })}
          {g.nodes.map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <rect x="-15" y="-25" width="30" height="50" rx="7" fill="#1c1c1e" stroke="rgb(255 255 255 / 0.55)" strokeWidth="1.5" />
              <rect x="-10.5" y="-19" width="21" height="34" rx="3" fill={i === 1 && pool > 0.5 && p < 0.8 ? 'var(--accent)' : 'rgb(255 255 255 / 0.14)'} />
            </g>
          ))}
          {[0, 1, 2, 3].map((b) => (
            <rect key={b} width="24" height="24" rx="5" fill="#fff" opacity={b < blocks ? 1 - ramp(sync, 0, 0.3) : 0}
              x={(gi ? 453 : 105) + b * 30}
              y={354 - sync * 40} />
          ))}
        </g>
      ))}
      <g transform={`translate(${server.join(' ')})`} opacity={1 - off * 0.35}>
        <rect x="-84" y="-54" width="168" height="108" rx="20" fill={off > 0.5 ? 'transparent' : '#fff'} stroke="rgb(255 255 255 / 0.5)" strokeWidth="1.5" strokeDasharray={off > 0.5 ? '9 8' : undefined} />
        <text y={sync > 0.5 ? 30 : 7} className={`t-lg mid ${off > 0.5 ? '' : 'on'}`}>{off > 0.5 ? 'Offline' : 'Server'}</text>
        {sync > 0.5 && [0, 1, 2, 3].map((b) => <rect key={b} x={-57 + b * 30} y="-30" width="24" height="24" rx="5" fill="var(--accent-deep)" opacity={ramp(sync, 0.8, 1)} />)}
      </g>
      <text x="330" y="548" className="t-md mid dim">{text}</text>
    </svg>
  )
}
