import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from 'react'
import { projects, skills, type Project, type ProjectId } from '../content'
import { fieldWorks } from '../field/Field'
import { clamp, ramp, reducedMotion, useProgress, useWide } from '../lib/motion'
import { AiDiagram } from '../diagrams/AiDiagram'
import { CitiDiagram } from '../diagrams/CitiDiagram'
import { ViewDiagram } from '../diagrams/ViewDiagram'
import { MeshDiagram } from '../diagrams/MeshDiagram'
import { KontrolPanel } from '../diagrams/KontrolPanel'

export type DiagramProps = { p: number }
/** x and y are percentages of the drawing; `on` says whether it names the first shape or the second. */
type Label = { text: string; x: number; y: number; on: 1 | 2; note?: string; mid?: boolean }
type Art = { shapes: string; alt: string; labels: Label[]; Plain?: ComponentType<DiagramProps>; still: number }

const art: Record<ProjectId, Art> = {
  ai: {
    shapes: 'ai ai2', still: 1, Plain: AiDiagram,
    alt: 'A ball of light splits into a master that streams jobs to four workers: speech, vision, documents, and images and video.',
    labels: [
      { text: 'Master', x: 21, y: 73, on: 2, mid: true },
      { text: 'Speech', note: 'Whisper, Kokoro', x: 73.5, y: 14.75, on: 2 },
      { text: 'Vision', note: 'Qwen3-VL, MiniCPM', x: 73.5, y: 38.25, on: 2 },
      { text: 'Documents', note: 'Surya, Marker', x: 73.5, y: 61.75, on: 2 },
      { text: 'Images and video', note: 'Flux, LTX, Wan', x: 73.5, y: 85.25, on: 2 },
    ],
  },
  citiflow: {
    shapes: 'citi citi2', still: 1, Plain: CitiDiagram,
    alt: 'A junction with a long queue. The camera counts it, the light turns green for longer, and the queue drives through.',
    labels: [
      { text: 'Queue measured by camera', x: 3, y: 9, on: 1 },
      { text: 'Longer queue, longer green', x: 3, y: 9, on: 2 },
    ],
  },
  view: {
    shapes: 'eye scan', still: 1, Plain: ViewDiagram,
    alt: 'An eye that follows the cursor turns into a laser scan of hills, with a fence of light and a person who has crossed it.',
    labels: [{ text: 'Fence crossed', x: 26, y: 22, on: 2 }],
  },
  bitmesh: {
    shapes: 'mesh mesh2', still: 1, Plain: MeshDiagram,
    alt: 'Eight nodes send payments to a central server. The server disappears and the nodes form two pools that pass payments among themselves.',
    labels: [
      { text: 'Server online', x: 50, y: 0, on: 1, mid: true },
      { text: 'Server lost, pools keep trading', x: 50, y: 14, on: 2, mid: true },
    ],
  },
  kontrol: { shapes: 'kontrol', still: 1, alt: '', labels: [] },
}

function Words({ project }: { project: Project }) {
  return (
    <div className="scene-text">
      <h2>{project.name}</h2>
      <p className="scene-what">{project.what}</p>
      {project.body.map((t) => <p key={t}>{t}</p>)}
      <p className="scene-stack">{project.stack}</p>
      {(project.status || project.links.length > 0) && (
        <p className="scene-links">
          {project.status && <span className="status">{project.status}</span>}
          {project.links.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noreferrer">{l.label}</a>
          ))}
        </p>
      )}
    </div>
  )
}

const Tags = ({ labels, shown }: { labels: Label[]; shown: (l: Label) => number }) =>
  labels.map((l) => (
    <span key={l.text} className={`tag ${l.mid ? 'tag-mid' : ''}`} aria-hidden style={{ left: `${l.x}%`, top: `${l.y}%`, opacity: shown(l) }}>
      {l.text}
      {l.note && <small>{l.note}</small>}
    </span>
  ))

/** One project in the page flow: phones, reduced motion, and browsers without WebGL. */
function Scene({ project }: { project: Project }) {
  const slot = useRef<HTMLDivElement>(null)
  const { shapes, alt, labels, Plain, still } = art[project.id]
  const p = clamp(useProgress(slot, still, 'top 78%', 'bottom 42%') / 0.94)
  const kontrol = project.id === 'kontrol'

  return (
    <article className={`scene scene-${project.id}`}>
      <div className="scene-stick">
        <Words project={project} />
        {!fieldWorks && Plain ? (
          <div className="scene-plain card" ref={slot}><Plain p={p} /></div>
        ) : (
          <div className="scene-art" ref={slot} data-field={shapes} {...(kontrol ? {} : { role: 'img', 'aria-label': alt })}>
            {kontrol && <div className="panel-in" style={{ '--in': fieldWorks ? ramp(p, 0.3, 0.5) : 1 } as CSSProperties}><KontrolPanel p={1} /></div>}
            <Tags labels={labels} shown={(l) => ((l.on === 1 ? p > 0.25 && p < 0.7 : p > 0.72) ? 1 : 0)} />
          </div>
        )}
      </div>
    </article>
  )
}

/** Every step of the show: which project, and which of its shapes. */
const steps = projects.flatMap((p, i) => art[p.id].shapes.split(' ').map((_, turn) => ({ i, turn })))
const firstStep = (i: number) => steps.findIndex((s) => s.i === i)

/**
 * Wide screens: one fixed stage. Scrolling moves through the steps, and each step is a finished picture:
 * the words change in place while the dust turns from one shape into the next. Field reads the same
 * `data-steps`, so both always change together.
 */
function Stage() {
  const ref = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  useEffect(() => {
    const check = () => {
      const box = ref.current!.getBoundingClientRect()
      setAt(Math.min(steps.length - 1, Math.max(0, Math.floor((-box.top / (box.height - innerHeight)) * steps.length))))
    }
    check()
    addEventListener('scroll', check, { passive: true })
    addEventListener('resize', check)
    return () => {
      removeEventListener('scroll', check)
      removeEventListener('resize', check)
    }
  }, [])
  const go = (i: number) => {
    const box = ref.current!.getBoundingClientRect()
    scrollTo({ top: box.top + scrollY + ((box.height - innerHeight) * (firstStep(i) + 0.4)) / steps.length, behavior: 'instant' })
  }
  const now = steps[at]

  return (
    <div className="stage" ref={ref} data-steps={steps.length} style={{ height: `${100 + steps.length * 58}vh` }}>
      <div className="stage-stick">
        {projects.map((project, i) => {
          const { shapes, alt, labels } = art[project.id]
          const on = now.i === i
          const kontrol = project.id === 'kontrol'
          return (
            <article key={project.id} className={`scene scene-${project.id} ${on ? 'on' : ''}`}>
              <Words project={project} />
              <div className="scene-art" data-field={shapes} data-step={firstStep(i)} {...(kontrol ? {} : { role: 'img', 'aria-label': alt })}>
                {kontrol && <div className="panel-in"><KontrolPanel p={1} /></div>}
                <Tags labels={labels} shown={(l) => (on && l.on === now.turn + 1 ? 1 : 0)} />
              </div>
            </article>
          )
        })}
        <nav className="rail" aria-label="Projects">
          {projects.map((p, i) => {
            const turns = steps.filter((s) => s.i === i).length
            const done = now.i > i ? 1 : now.i < i ? 0 : (now.turn + 1) / turns
            return (
              <button key={p.id} type="button" aria-current={now.i === i || undefined} onClick={() => go(i)} style={{ '--done': done } as CSSProperties}>{p.name}</button>
            )
          })}
        </nav>
      </div>
    </div>
  )
}

export function Engineer() {
  const staged = useWide() && fieldWorks && !reducedMotion()
  return (
    <>
      {staged ? <Stage /> : projects.map((p) => <Scene key={p.id} project={p} />)}
      <div className="skills wrap" data-field="dust">
        <h2>What I work with</h2>
        <dl>
          {skills.map((s) => (
            <div key={s.field}><dt>{s.field}</dt><dd>{s.with}</dd></div>
          ))}
        </dl>
      </div>
    </>
  )
}
