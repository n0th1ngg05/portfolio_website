import { useEffect, useState } from 'react'
import { ramp, reducedMotion } from '../lib/motion'

const tracks = ['Demo track one', 'Demo track two', 'Demo track three']
const apps = ['Spotify', 'Chrome']

export function KontrolPanel({ p }: { p: number }) {
  const [now, setNow] = useState(() => new Date())
  const [track, setTrack] = useState(0)
  const [app, setApp] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [auto, setAuto] = useState(true)
  const [load, setLoad] = useState([34, 58, 71])

  useEffect(() => {
    const id = setInterval(() => {
      setNow(new Date())
      if (!reducedMotion())
        setLoad((l) => l.map((v, i) => Math.round(Math.min(94, Math.max(18, v + (Math.random() - 0.5) * [26, 22, 6][i])))))
    }, 1200)
    return () => clearInterval(id)
  }, [])

  const skip = (n: number) => { setTrack((t) => (t + n + tracks.length) % tracks.length); setPlaying(true) }
  const lamps = [
    ['CPU', load[0]], ['GPU', load[1]], ['RAM', load[2]],
  ] as const
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
  const date = now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })

  return (
    <div className="kontrol">
      <div className="case" style={{ transform: `perspective(1400px) rotateX(${(1 - ramp(p, 0, 0.6)) * 38}deg)` }}>
        <div className="screens">
          <div className="oled">
            <span>{date}</span>
            <strong>{time}</strong>
            <span>Kolkata 24°C, clear</span>
          </div>
          <div className="oled oled-small">
            <span>CPU {load[0]}%</span>
            <span>GPU {load[1]}%</span>
            <span>RAM {load[2]}%</span>
            <span>FAN {auto ? '45% auto' : '60% knob'}</span>
          </div>
          <div className="oled">
            <span>{apps[app]} {app + 1}/2</span>
            <span className="oled-track">{tracks[track]}</span>
            <span className={`oled-bars ${playing ? '' : 'paused'}`} aria-hidden>
              {Array.from({ length: 16 }, (_, i) => <i key={i} style={{ animationDelay: `${-((i * 53) % 17) / 10}s` }} />)}
            </span>
          </div>
        </div>
        <div className="controls">
          <div className="lamps">
            {lamps.map(([name, v]) => (
              <span key={name} className="lamp">
                <i className={v < 60 ? 'on g' : ''} /><i className={v >= 60 && v <= 85 ? 'on y' : ''} /><i className={v > 85 ? 'on r' : ''} />
                {name}
              </span>
            ))}
          </div>
          <div className="keys">
            <button type="button" onClick={() => skip(-1)}>Prev</button>
            <button type="button" onClick={() => setPlaying((v) => !v)}>{playing ? 'Pause' : 'Play'}</button>
            <button type="button" onClick={() => skip(1)}>Next</button>
            <button type="button" onClick={() => setApp((a) => 1 - a)}>App</button>
            <button type="button" onClick={() => setAuto((v) => !v)}>Fan</button>
          </div>
        </div>
      </div>
      <p className="kontrol-note">Press the buttons. The clock is real, the other readings are samples.</p>
    </div>
  )
}
