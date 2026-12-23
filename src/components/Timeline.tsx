import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { clips, ym, type Clip } from '../content'
import { fieldWorks } from '../field/Field'
import { clamp, reducedMotion, useWide } from '../lib/motion'

const today = () => { const d = new Date(); return ym(d.getFullYear(), d.getMonth() + 1) + d.getDate() / 372 }
const START = ym(2023, 8)
const tracks = ['Study', 'Work', 'Studio', 'Events', 'Projects'] as const

/**
 * His career as threads of light. The dust builds the grid first; when it stands, a playhead sweeps
 * to today and draws the threads. Point at one, or press it, to read about it.
 */
export function Timeline() {
  const [picked, setPicked] = useState<Clip>(() => clips.find((c) => c.id === 'techno')!)
  const [seen, setSeen] = useState(reducedMotion)
  const threads = useRef<HTMLDivElement>(null)
  const built = useWide() && fieldWorks
  useEffect(() => {
    if (seen) return
    if (built) {
      const el = threads.current!
      let wait = 0
      // Let the finished grid stand for a moment before the playhead sets off.
      const go = () => { wait = window.setTimeout(() => setSeen(true), 350) }
      el.addEventListener('formed', go)
      return () => { clearTimeout(wait); el.removeEventListener('formed', go) }
    }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setSeen(true) }, { threshold: 0.35 })
    io.observe(threads.current!)
    return () => io.disconnect()
  }, [seen, built])

  const now = today()
  const end = now + 1.5 / 12
  const at = (v: number) => clamp((v - START) / (end - START))
  const years: number[] = []
  for (let y = 2024; at(y) < 0.94; y++) years.push(y)

  return (
    <section className="timeline wrap" id="timeline" {...(built ? {} : { 'data-field': 'dust' })}>
      <div className="timeline-top">
        <h2>The timeline so far</h2>
        <div className="inspector" aria-live="polite">
          <p className="scene-what">{picked.name}</p>
          <p>{picked.detail}</p>
          <p className="inspector-dates">{picked.dates}</p>
        </div>
      </div>
      <div ref={threads} className={`threads ${seen ? 'seen' : ''}`} {...(built ? { 'data-field': 'threads', 'data-from': 0.74 } : {})}>
        <div className="ruler" aria-hidden>
          {years.map((y) => <span key={y} style={{ left: `${at(y) * 100}%` }}>{y}</span>)}
        </div>
        {tracks.map((t) => {
          const mine = clips.filter((c) => c.track === t)
          const rows = Math.max(...mine.map((c) => c.row ?? 0)) + 1
          return (
            <div className="track" key={t}>
              <h3>{t}</h3>
              <div className="lane" style={{ height: `calc(var(--row) * ${rows})` }}>
                {mine.map((c) => {
                  const from = at(c.start), len = at(c.end ?? now) - from
                  return (
                    <button key={c.id} type="button" className="thread" aria-pressed={picked.id === c.id}
                      aria-label={`${c.name}, ${c.dates}`} onClick={() => setPicked(c)}
                      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setPicked(c) }}
                      style={{ left: `${from * 100}%`, width: `calc(${len * 100}% - 4px)`, top: `calc(var(--row) * ${c.row ?? 0})`, '--from': from, '--len': len } as CSSProperties}>
                      {c.short ?? c.name}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
        <span className="playhead" style={{ '--now': at(now) } as CSSProperties} aria-hidden />
      </div>
      <ol className="history">
        {[...clips].sort((a, b) => b.start - a.start).map((c) => (
          <li key={c.id} className="history-item">
            <strong>{c.name}</strong>
            <span>{c.dates}</span>
            <p>{c.detail}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
