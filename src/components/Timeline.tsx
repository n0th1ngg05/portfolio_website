import { useState } from 'react'
import { clips, ym, type Clip } from '../content'
import { clamp } from '../lib/motion'

const today = () => { const d = new Date(); return ym(d.getFullYear(), d.getMonth() + 1) + d.getDate() / 372 }
const START = ym(2023, 8)
const tracks = ['Study', 'Work', 'Studio', 'Events', 'Projects'] as const

/** His career laid out like the editing timeline he works in: tracks, clips and a playhead at today. */
export function Timeline() {
  const [picked, setPicked] = useState<Clip>(() => clips.find((c) => c.id === 'techno')!)
  const now = today()
  const end = now + 1.5 / 12
  const at = (v: number) => clamp((v - START) / (end - START)) * 100
  const years: number[] = []
  for (let y = 2024; y < end; y++) years.push(y)

  return (
    <section className="timeline wrap" id="timeline" data-field="dust">
      <h2>The timeline so far</h2>
      <div className="editor card" data-light>
        <div className="ruler" aria-hidden>
          {years.map((y) => <span key={y} style={{ left: `${at(y)}%` }}>{y}</span>)}
        </div>
        <div className="tracks">
          <span className="playhead" style={{ left: `calc(var(--label) + (100% - var(--label)) * ${at(now) / 100})` }} aria-hidden />
          {tracks.map((t) => {
            const mine = clips.filter((c) => c.track === t)
            const rows = Math.max(...mine.map((c) => c.row ?? 0)) + 1
            return (
              <div className="track" key={t}>
                <h3>{t}</h3>
                <div className="lane" style={{ height: `calc(var(--clip) * ${rows} + 5px * ${rows - 1})` }}>
                  {mine.map((c) => (
                    <button key={c.id} type="button" className={`clip clip-${t.toLowerCase()}`} aria-pressed={picked.id === c.id}
                      aria-label={`${c.name}, ${c.dates}`} onClick={() => setPicked(c)}
                      style={{ left: `${at(c.start)}%`, width: `calc(${at(c.end ?? now) - at(c.start)}% - 3px)`, top: `calc((var(--clip) + 5px) * ${c.row ?? 0})` }}>
                      {c.short ?? c.name}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
        <div className="inspector" aria-live="polite">
          <p className="scene-what">{picked.name}</p>
          <p>{picked.detail}</p>
          <p className="inspector-dates">{picked.dates}</p>
        </div>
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
