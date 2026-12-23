import { useRef, useState } from 'react'
import { cues, person, studio } from '../content'
import { reducedMotion, useProgress } from '../lib/motion'
import { LedWall } from './LedWall'

export function Creator() {
  const ref = useRef<HTMLDivElement>(null)
  const p = useProgress(ref, 0, 'top top', 'bottom bottom')
  const [picked, setPicked] = useState(0)
  const still = reducedMotion()
  const cue = still ? picked : Math.min(cues.length - 1, Math.floor(p * cues.length))

  const choose = (i: number) => {
    if (still) return setPicked(i)
    const el = ref.current!
    const room = el.offsetHeight - innerHeight
    const top = el.getBoundingClientRect().top + scrollY
    scrollTo({ top: top + (room * (i + 0.5)) / cues.length, behavior: 'smooth' })
  }

  return (
    <>
      <div className="show" ref={ref}>
        <div className="show-stick">
          <span className="ghost" data-field="dust" aria-hidden />
          <LedWall cue={cue} />
          <div className="show-info">
            <div className="cues" role="group" aria-label="Choose what the wall plays">
              {cues.map((c, i) => (
                <button key={c.id} type="button" aria-pressed={i === cue} onClick={() => choose(i)}>{c.name}</button>
              ))}
            </div>
            <div className="cue-text" aria-live="polite">
              <p className="scene-what">{cues[cue].title}</p>
              <p>{cues[cue].body}</p>
            </div>
          </div>
        </div>
      </div>
      <div className="studio wrap">
        <h2>{studio.line}</h2>
        <div className="studio-text card" data-light>
          <p className="scene-what">{studio.name}</p>
          <p>{studio.body}</p>
          <p><strong>{studio.views}.</strong></p>
          <p className="scene-stack">{studio.tools}</p>
          <p className="scene-links"><a href={person.studio} target="_blank" rel="noreferrer">Visit the studio site</a></p>
        </div>
      </div>
    </>
  )
}
