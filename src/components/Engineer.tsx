import { useRef, type ComponentType, type CSSProperties } from 'react'
import { projects, skills, type Project, type ProjectId } from '../content'
import { fieldWorks } from '../field/Field'
import { clamp, ramp, useProgress, useWide } from '../lib/motion'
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

function Scene({ project }: { project: Project }) {
  const ref = useRef<HTMLElement>(null)
  const slot = useRef<HTMLDivElement>(null)
  const wide = useWide()
  const { shapes, alt, labels, Plain, still } = art[project.id]
  // Wide screens pin the scene; phones play it as the drawing scrolls past.
  const raw = useProgress(wide ? ref : slot, still, wide ? 'top 55%' : 'top 78%', wide ? 'bottom 104%' : 'bottom 42%')
  const p = clamp(raw / 0.94)
  const kontrol = project.id === 'kontrol'

  return (
    <article ref={ref} className={`scene scene-${project.id}`}>
      <div className="scene-stick">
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
        {!fieldWorks && Plain ? (
          <div className="scene-plain card" ref={slot}><Plain p={p} /></div>
        ) : (
          <div className="scene-art" ref={slot} data-field={shapes} {...(kontrol ? {} : { role: 'img', 'aria-label': alt })}>
            {kontrol && (
              <div className="panel-in" style={{ '--in': fieldWorks ? ramp(p, 0.3, 0.5) : 1 } as CSSProperties}><KontrolPanel p={1} /></div>
            )}
            {labels.map((l) => (
              <span key={l.text} className={`tag ${l.mid ? 'tag-mid' : ''}`} aria-hidden
                style={{ left: `${l.x}%`, top: `${l.y}%`, opacity: l.on === 1 ? ramp(p, 0.3, 0.4) * (1 - ramp(p, 0.55, 0.64)) : ramp(p, 0.74, 0.86) }}>
                {l.text}
                {l.note && <small>{l.note}</small>}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  )
}

export function Engineer() {
  return (
    <>
      {projects.map((p) => <Scene key={p.id} project={p} />)}
      <div className="skills wrap" data-field="dust">
        <h2>What I work with</h2>
        <dl>
          {skills.map((s) => (
            <div key={s.group}><dt>{s.group}</dt><dd>{s.items}</dd></div>
          ))}
        </dl>
      </div>
    </>
  )
}
