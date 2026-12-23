import { useEffect, useRef } from 'react'
import { mix, reducedMotion } from '../lib/motion'

type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; hue: number }

const HOT = 'a, button, [role="button"], [data-press]'
const RING = Array.from({ length: 40 }, (_, i) => ({
  a: (i / 40) * Math.PI * 2 + (Math.random() - 0.5) * 0.12,
  off: (Math.random() - 0.5) * 3,
  size: 0.6 + Math.random() * 0.75,
}))
const REACH = 46 // how far from the pointer the dot, glow and ring can draw

/**
 * The pointer is one bright speck of the dust. It sheds a trail when it moves
 * and opens into a ring over anything that can be pressed. Touch screens and
 * people who ask for less motion keep their normal pointer.
 */
export function Cursor() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const c = canvas?.getContext('2d')
    if (!canvas || !c || reducedMotion() || !matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(forced-colors: active)').matches) return
    const root = document.documentElement
    const site = document.querySelector('.site')!

    let dpr = 1
    const at = { x: 0, y: 0, inside: false }
    const from = { x: 0, y: 0 }
    let show = 0, open = 0, press = 0, hot = false, down = false
    let sparks: Spark[] = []
    let raf = 0, last = 0, turn = 0, tick = 0
    let accent = '#2f8cff', deep = '#0a4fe0', pale = '#a9dcff'
    let dirty: [number, number, number, number] | null = null

    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2)
      canvas.width = Math.round(innerWidth * dpr)
      canvas.height = Math.round(innerHeight * dpr)
      dirty = null
    }
    const shed = (x: number, y: number, vx: number, vy: number, life: number) => {
      if (sparks.length > 420) sparks.shift()
      sparks.push({ x, y, vx, vy, age: 0, life, size: 0.6 + Math.pow(Math.random(), 3) * 1.8, hue: Math.random() })
    }
    const dot = (x: number, y: number, r: number) => {
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.fill()
    }

    const frame = (ms: number) => {
      const dt = Math.min((ms - last) / 1000, 0.05)
      last = ms
      // The colours fade from one side to the other, so keep reading them.
      if (tick++ % 6 === 0) {
        const css = getComputedStyle(site)
        accent = css.getPropertyValue('--accent')
        deep = css.getPropertyValue('--accent-deep')
        pale = css.getPropertyValue('--pale')
      }
      const k = 1 - Math.pow(0.00002, dt)
      show = mix(show, at.inside ? 1 : 0, k)
      open = mix(open, hot ? 1 : 0, k)
      press = mix(press, down ? 1 : 0, k)
      turn += dt * (0.5 + open * 1.1)

      // Trail: specks left along the path since the last frame.
      const dx = at.x - from.x, dy = at.y - from.y
      const gone = Math.hypot(dx, dy)
      if (at.inside && gone > 1) {
        const count = Math.min(48, Math.ceil(gone / 1.5))
        for (let i = 0; i < count; i++) {
          const t = (i + Math.random()) / count
          const loose = 2 + Math.random() * 5
          shed(from.x + dx * t + (Math.random() - 0.5) * loose, from.y + dy * t + (Math.random() - 0.5) * loose,
            dx * 0.7 + (Math.random() - 0.5) * 26, dy * 0.7 + (Math.random() - 0.5) * 26, 0.25 + Math.random() * 0.55)
        }
      }
      from.x = at.x
      from.y = at.y

      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (dirty) c.clearRect(dirty[0], dirty[1], dirty[2] - dirty[0], dirty[3] - dirty[1])
      const box: [number, number, number, number] = [at.x - REACH, at.y - REACH, at.x + REACH, at.y + REACH]

      sparks = sparks.filter((s) => (s.age += dt) < s.life)
      for (const s of sparks) {
        s.x += s.vx * dt
        s.y += s.vy * dt
        const left = 1 - s.age / s.life
        c.globalAlpha = left * left * show
        c.fillStyle = s.hue < 0.3 ? '#fff' : s.hue < 0.7 ? pale : accent
        dot(s.x, s.y, s.size * (0.4 + left * 0.6))
        box[0] = Math.min(box[0], s.x - 4); box[1] = Math.min(box[1], s.y - 4)
        box[2] = Math.max(box[2], s.x + 4); box[3] = Math.max(box[3], s.y + 4)
      }
      dirty = box

      if (show > 0.01) {
        const { x, y } = at
        // Glow
        const halo = 20 + open * 12
        const g = c.createRadialGradient(x, y, 0, x, y, halo)
        g.addColorStop(0, accent)
        g.addColorStop(1, `color-mix(in srgb, ${accent} 0%, transparent)`)
        c.globalAlpha = show * (0.45 - open * 0.3)
        c.fillStyle = g
        dot(x, y, halo)
        // Ring of dust, on a line of the deep colour so it also reads on white buttons
        if (open > 0.02) {
          const r = 5 + open * 13 - press * 5
          c.globalAlpha = show * open * 0.6
          c.strokeStyle = deep
          c.lineWidth = 2.5
          c.beginPath()
          c.arc(x, y, r, 0, Math.PI * 2)
          c.stroke()
          c.globalAlpha = show * open
          RING.forEach((d, i) => {
            c.fillStyle = i % 3 ? '#fff' : pale
            dot(x + Math.cos(d.a + turn) * (r + d.off * open), y + Math.sin(d.a + turn) * (r + d.off * open), d.size)
          })
        }
        // The speck itself, always exactly where the pointer is
        const r = 5.2 - open * 2.4 - press * 1.3 * (1 - open)
        c.globalAlpha = show * (0.25 + open * 0.55)
        c.fillStyle = deep
        dot(x, y, r + 1.4)
        c.globalAlpha = show
        c.fillStyle = '#fff'
        dot(x, y, r)
      }
      c.globalAlpha = 1
      raf = at.inside || show > 0.01 || sparks.length ? requestAnimationFrame(frame) : 0
      if (!raf) c.clearRect(0, 0, innerWidth, innerHeight)
    }
    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }

    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return out()
      if (!at.inside) {
        at.inside = true
        from.x = e.clientX
        from.y = e.clientY
        root.classList.add('mote')
      }
      at.x = e.clientX
      at.y = e.clientY
      wake()
    }
    const over = (e: PointerEvent) => (hot = !!(e.target as Element | null)?.closest?.(HOT))
    const hold = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      down = true
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2
        const v = 50 + Math.random() * 130
        shed(e.clientX, e.clientY, Math.cos(a) * v, Math.sin(a) * v, 0.25 + Math.random() * 0.35)
      }
    }
    const free = () => (down = false)
    const out = () => {
      at.inside = down = false
      root.classList.remove('mote')
    }

    resize()
    addEventListener('resize', resize)
    addEventListener('pointermove', move, { passive: true })
    addEventListener('pointerover', over, { passive: true })
    addEventListener('pointerdown', hold, { passive: true })
    addEventListener('pointerup', free)
    addEventListener('pointercancel', free)
    addEventListener('blur', free)
    root.addEventListener('pointerleave', out)
    return () => {
      cancelAnimationFrame(raf)
      root.classList.remove('mote')
      removeEventListener('resize', resize)
      removeEventListener('pointermove', move)
      removeEventListener('pointerover', over)
      removeEventListener('pointerdown', hold)
      removeEventListener('pointerup', free)
      removeEventListener('pointercancel', free)
      removeEventListener('blur', free)
      root.removeEventListener('pointerleave', out)
    }
  }, [])

  return <canvas ref={ref} className="cursor" aria-hidden />
}
