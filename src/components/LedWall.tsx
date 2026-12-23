import { useEffect, useRef } from 'react'
import { cues } from '../content'
import { clamp, reducedMotion } from '../lib/motion'

type RGB = [number, number, number]
const PINK: RGB = [255, 78, 172]
const MAGENTA: RGB = [236, 10, 128]
const BLUSH: RGB = [255, 226, 240]

type Pattern = (x: number, y: number, t: number, a: number) => [number, RGB, RGB, number]

/** Stage beams swinging from the rig. */
const lights: Pattern = (x, y, t, a) => {
  const slim = Math.min(1, a / 2.3)
  let b = 0
  for (let i = 0; i < 5; i++) {
    const from = 0.1 + i * 0.2
    const lean = Math.sin(t * (0.7 + i * 0.13) + i * 1.9) * 0.55 * slim
    const d = (x - from) * a - lean * (y + 0.06)
    const width = (0.035 + y * 0.14) * slim
    b += Math.exp(-((d / width) ** 2)) * (1.05 - y * 0.55)
  }
  return [clamp(b) * 0.95, MAGENTA, PINK, clamp(b * 1.05 - y * 0.6)]
}

/** A lens iris opening and closing. */
const camera: Pattern = (x, y, t, a) => {
  const dx = (x - 0.5) * a
  const dy = y - 0.5
  const r = Math.hypot(dx, dy)
  const wide = a > 1.6 ? 1 : 0
  const open = 0.3 + wide * 0.08 + (0.16 + wide * 0.02) * Math.sin(t * 0.9)
  const step = Math.PI / 4
  const turn = Math.atan2(dy, dx) + t * 0.12 + open * 1.6
  const k = turn - Math.floor(turn / step) * step - step / 2
  const edge = r * Math.cos(k) - open
  if (edge < 0) return [0.1 + 0.16 * clamp(1 - r / open), MAGENTA, PINK, 0.3]
  const blade = 0.5 + k / step
  const rim = Math.exp(-edge * 26)
  return [clamp(rim * 0.9 + (0.14 + blade * 0.72) * Math.exp(-edge * 0.55)), MAGENTA, BLUSH, clamp(rim + blade * 0.12)]
}

/** Level meters bouncing out from the centre line. */
const action: Pattern = (x, y, t) => {
  const n = 34
  const col = Math.floor(x * n)
  if (x * n - col > 0.78) return [0, MAGENTA, PINK, 0]
  const mid = 1 - Math.abs((col + 0.5) / n - 0.5) * 1.1
  const beat = Math.pow(0.5 + 0.5 * Math.sin(t * 6.2), 3)
  const h = mid * (0.12 + 0.3 * Math.abs(Math.sin(t * 2.3 + col * 1.31) * Math.sin(t * 1.4 + col * 0.47)) + 0.12 * beat)
  const d = Math.abs(y - 0.5)
  return [d < h ? 0.9 : 0.02, MAGENTA, PINK, clamp(d * 2.6)]
}

/** Comets circling back, like a clip on loop. */
const replay: Pattern = (x, y, t, a) => {
  const dx = (x - 0.5) * a
  const dy = y - 0.5
  const r = Math.hypot(dx, dy)
  const ang = Math.atan2(dy, dx) / (Math.PI * 2)
  let b = 0
  for (let i = 0; i < 5; i++) {
    const ring = Math.exp(-(((r - (0.3 + i * 0.2)) / 0.055) ** 2))
    const tail = ang + t * (0.34 - i * 0.045) + i * 0.29
    b += ring * Math.pow(1 - (tail - Math.floor(tail)), 2.2)
  }
  return [clamp(b * 1.25), MAGENTA, BLUSH, clamp(b * b * 0.8)]
}

/** Same order as `cues` in content.ts. */
const patterns = [lights, camera, action, replay]

export function LedWall({ cue }: { cue: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const cueRef = useRef(cue)
  const draw = useRef<(() => void) | null>(null)

  useEffect(() => {
    cueRef.current = cue
    draw.current?.()
  }, [cue])

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const low = document.createElement('canvas')
    const lctx = low.getContext('2d')!
    const mask = document.createElement('canvas')
    const still = reducedMotion()
    let cols = 0, rows = 0, cell = 0
    let texts: Uint8ClampedArray[] = []
    let from = cueRef.current, to = cueRef.current, changed = -10
    let raf = 0, visible = false, last = 0
    const touch = { x: -9, y: -9, at: -9 }

    const layout = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      const w = canvas.clientWidth, h = canvas.clientHeight
      if (!w || !h) return
      cell = Math.max(3, Math.round((w < 700 ? 3.6 : Math.min(9, w / 150)) * dpr))
      cols = Math.floor((w * dpr) / cell)
      rows = Math.floor((h * dpr) / cell)
      canvas.width = cols * cell
      canvas.height = rows * cell
      low.width = cols
      low.height = rows

      mask.width = canvas.width
      mask.height = canvas.height
      const m = mask.getContext('2d')!
      const dot = document.createElement('canvas')
      dot.width = dot.height = cell
      const d = dot.getContext('2d')!
      d.fillStyle = '#070405'
      d.fillRect(0, 0, cell, cell)
      d.globalCompositeOperation = 'destination-out'
      d.beginPath()
      d.arc(cell / 2, cell / 2, cell * 0.43, 0, Math.PI * 2)
      d.fill()
      m.fillStyle = m.createPattern(dot, 'repeat')!
      m.fillRect(0, 0, mask.width, mask.height)

      const tc = document.createElement('canvas')
      tc.width = cols
      tc.height = rows
      const t = tc.getContext('2d', { willReadFrequently: true })!
      texts = cues.map((c) => {
        t.clearRect(0, 0, cols, rows)
        t.fillStyle = '#fff'
        t.textAlign = 'center'
        t.textBaseline = 'middle'
        const font = (px: number) => `800 ${px}px "Mona Sans Variable", sans-serif`
        let size = rows * 0.62
        t.font = font(size)
        size = Math.min(size, (size * cols * 0.86) / t.measureText(c.word).width)
        t.font = font(size)
        t.fillText(c.word, cols / 2, rows / 2 + size * 0.04)
        const px = t.getImageData(0, 0, cols, rows).data
        return Uint8ClampedArray.from({ length: cols * rows }, (_, i) => px[i * 4 + 3])
      })
    }

    const render = (time: number) => {
      if (!cols || !texts.length) return
      if (cueRef.current !== to) {
        from = to
        to = cueRef.current
        changed = time
      }
      const prog = still ? 2 : (time - changed) / 0.75
      const img = lctx.createImageData(cols, rows)
      const aspect = cols / rows
      const age = time - touch.at
      for (let r = 0, i = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++, i++) {
          const x = c / cols, y = r / rows
          const id = x + 0.18 * Math.sin(r * 12.9898) < prog * 1.4 - 0.2 ? to : from
          let [b, a1, a2, m] = patterns[id](x, y, still ? 4 : time, aspect)
          if (age < 1.6) {
            const dist = Math.hypot((x - touch.x) * aspect, y - touch.y)
            b += clamp(1 - Math.abs(dist - age * 1.3) * 9) * (1 - age / 1.6)
          }
          const text = texts[id][i] / 255
          b = 0.05 + b * 0.75 * (1 - text)
          for (let k = 0; k < 3; k++) img.data[i * 4 + k] = (a1[k] + (a2[k] - a1[k]) * m) * b * (1 - text) + 255 * text
          img.data[i * 4 + 3] = 255
        }
      }
      lctx.putImageData(img, 0, 0)
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(low, 0, 0, canvas.width, canvas.height)
      ctx.drawImage(mask, 0, 0)
    }

    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop)
      if (ms - last < 30) return
      last = ms
      render(ms / 1000)
    }
    const run = () => {
      cancelAnimationFrame(raf)
      if (visible && !still) raf = requestAnimationFrame(loop)
    }
    const refresh = () => { layout(); render(performance.now() / 1000) }
    const press = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect()
      touch.x = (e.clientX - b.left) / b.width
      touch.y = (e.clientY - b.top) / b.height
      touch.at = performance.now() / 1000
    }

    const ro = new ResizeObserver(refresh)
    ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; run() })
    io.observe(canvas)
    document.fonts.load('800 40px "Mona Sans Variable"').then(refresh)
    canvas.addEventListener('pointerdown', press)
    if (still) draw.current = () => render(4)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      canvas.removeEventListener('pointerdown', press)
      draw.current = null
    }
  }, [])

  return <canvas ref={ref} className="ledwall" data-press role="img" aria-label={`LED wall showing the word ${cues[cue].name}`} />
}
