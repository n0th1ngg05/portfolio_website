import { ramp } from '../lib/motion'

const workers = [
  { name: 'Speech', with: 'Whisper, Kokoro', y: 70 },
  { name: 'Vision', with: 'Qwen3-VL, MiniCPM', y: 200 },
  { name: 'Documents', with: 'Surya, Marker', y: 330 },
  { name: 'Images and video', with: 'Flux, LTX, Wan', y: 460 },
]

export function AiDiagram({ p }: { p: number }) {
  const master = ramp(p, 0, 0.18)
  const voice = ramp(p, 0.82, 1)
  return (
    <svg viewBox="0 0 660 560" role="img" aria-label="A master server hands jobs to four workers: speech, vision, documents, and images and video. Replies stream back.">
      {workers.map((w, i) => {
        const t = ramp(p, 0.12 + i * 0.17, 0.32 + i * 0.17)
        const d = `M196 280 C 300 280, 290 ${w.y}, 386 ${w.y}`
        return (
          <g key={w.name}>
            <path d={d} pathLength={1} className="ink" strokeDasharray="1" strokeDashoffset={1 - t} />
            {t > 0.98 && [0, 1].map((n) => (
              <circle key={n} r="5" className="packet glow" fill="var(--pale)"
                style={{ offsetPath: `path("${d}")`, animationDelay: `${-n * 1.3 - i * 0.4}s`, animationDirection: n ? 'reverse' : 'normal' }} />
            ))}
            <g style={{ opacity: t, transform: `translateX(${(1 - t) * 50}px)` }}>
              <rect x="386" y={w.y - 52} width="270" height="104" rx="52" className="plate" />
              <circle cx="628" cy={w.y} r="7" className="lit" />
              <text x="420" y={w.y - 4} className="t-lg">{w.name}</text>
              <text x="420" y={w.y + 22} className="t-sm dim">{w.with}</text>
            </g>
          </g>
        )
      })}
      <g style={{ transform: `scale(${0.6 + master * 0.4})`, transformOrigin: '110px 280px', opacity: master }}>
        <circle cx="110" cy="280" r="92" fill="#fff" />
        <text x="110" y="276" className="t-lg mid on">Master</text>
        <text x="110" y="300" className="t-sm mid on">state, search, jobs</text>
      </g>
      <g style={{ opacity: voice }}>
        {Array.from({ length: 19 }, (_, i) => (
          <rect key={i} x={26 + i * 9.2} y="412" width="4.5" height="46" rx="2.2" className="bar" style={{ animationDelay: `${-((i * 37) % 11) / 9}s` }} />
        ))}
        <text x="110" y="488" className="t-sm mid dim">Voice reply, streamed</text>
      </g>
    </svg>
  )
}
