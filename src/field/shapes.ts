// Every form the dust can take. A shape is two vec4s per particle:
//   p = x, y, depth, kind + tint   (x and y in px from the middle of its slot)
//   m = what `kind` needs: see KIND and place() in shader.ts
//       still: how dim (0 to 1), unused, dot size in px (0 for the usual mix). wave: place, distance, height, dot size. travel: dx, dy, speed, start (depth is the bend of the path).
//       orbit: radius, angle, speed, pulse along a link (0 for none).
//       ring: radius, angle, speed, how open it is (depth is its roll).

export const KIND = { still: 0, travel: 1, wave: 2, spin: 3, look: 4, orbit: 5, ring: 6 } as const
export type Shape = { p: Float32Array; m: Float32Array }
type Put = (x: number, y: number, z?: number, kind?: number, tint?: number, m?: [number, number, number, number]) => void
type Maker = (put: Put, n: number, w: number, h: number, el: HTMLElement) => void

const TAU = Math.PI * 2
const rnd = Math.random
const spread = (a: number) => (rnd() + rnd() - 1) * a

/** This share of the particles is loose dust that never joins a shape. The shader has the same number. */
export const LOOSE = 1 / 12

/**
 * Fills a drawing with evenly spaced dots, `gap` px apart: first along the outline, so the edge is crisp,
 * then inside it. Random dots clump, and a crowd of them reads as TV static.
 */
function stipple(wide: number, high: number, space: number, draw: (c: CanvasRenderingContext2D) => void, hit: (x: number, y: number, edge: boolean) => void) {
  // Small drawings are measured at three times their size, or their edges come out ragged.
  const zoom = space < 2.4 ? 3 : 1
  const w = wide * zoom, h = high * zoom, gap = space * zoom
  const c = document.createElement('canvas')
  const W = (c.width = Math.max(1, Math.round(w)))
  const H = (c.height = Math.max(1, Math.round(h)))
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = ctx.strokeStyle = '#fff'
  ctx.scale(zoom, zoom)
  draw(ctx)
  const data = ctx.getImageData(0, 0, W, H).data
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && data[(y * W + x) * 4 + 3] > 120
  const gw = Math.ceil(W / gap) + 1
  const taken: (number[] | undefined)[] = []
  const place = (x: number, y: number, room: number, edge: boolean) => {
    const gx = Math.floor(x / gap), gy = Math.floor(y / gap)
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      for (const [px, py] of pairs(taken[(gy + j) * gw + gx + i])) if ((px - x) ** 2 + (py - y) ** 2 < room * room) return
    }
    ;(taken[gy * gw + gx] ??= []).push(x, y)
    hit((x - w / 2) / zoom, (y - h / 2) / zoom, edge)
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (on(x, y) && !(on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1))) place(x + 0.5, y + 0.5, gap * 0.9, true)
  }
  for (let row = 0, y = 0; y < H; row++, y += gap * 0.87) for (let x = (row % 2) * gap * 0.5; x < W; x += gap) {
    const jx = x + spread(gap * 0.22), jy = y + spread(gap * 0.22)
    if (on(Math.floor(jx), Math.floor(jy))) place(jx, jy, gap * 0.72, false)
  }
}
const pairs = (list: number[] = []) => Array.from({ length: list.length / 2 }, (_, i) => [list[i * 2], list[i * 2 + 1]] as const)

/** Particles running from one point to another, for ever. */
const stream = (put: Put, n: number, x0: number, y0: number, x1: number, y1: number, speed = 0.22, tint = 0.8, fuzz = 1.6, bend = 0) => {
  for (let i = 0; i < n; i++) {
    const wide = fuzz * (1 + Math.pow(rnd(), 5) * 5)
    put(x0 + spread(wide), y0 + spread(wide), bend, KIND.travel, tint, [x1 - x0, y1 - y0, speed * (0.8 + rnd() * 0.4), rnd()])
  }
}
/** A turning ball of dust with a loose skin. */
const ball = (put: Put, n: number, x: number, y: number, r: number, tint = 0.3, speed = 0.3) => {
  for (let i = 0; i < n; i++) {
    const v = rnd() * 2 - 1
    const a = rnd() * TAU
    const ripple = 1 + 0.05 * Math.sin(a * 3 + v * 6) + 0.04 * Math.sin(a * 7 - v * 9)
    const d = r * ripple * (i % 9 === 0 ? 1 + Math.pow(rnd(), 3) * 0.5 : i % 7 === 0 ? 0.3 + rnd() * 0.6 : 1)
    put(x, y + v * d, 0, KIND.spin, tint + spread(0.2), [Math.sqrt(1 - v * v) * d, a, speed, 0])
  }
}
/** A point in a shape that turns around an upright line, `middle` px from the centre of its slot. */
const orbit = (put: Put, x: number, y: number, z: number, tint: number, speed: number, pulse = 0, middle = 0) =>
  put(middle, y, 0, KIND.orbit, tint, [Math.hypot(x, z), Math.atan2(z, x), speed, pulse])

/** A still camera looking down on a small world: x across, y up, z away. Returns px. */
const camera = (scale: number, yaw: number, pitch: number, dist: number) => (x: number, y: number, z: number): [number, number, number] => {
  const x1 = x * Math.cos(yaw) - z * Math.sin(yaw)
  const z1 = x * Math.sin(yaw) + z * Math.cos(yaw)
  const deep = dist + z1 * Math.cos(pitch) - y * Math.sin(pitch)
  const k = (scale * dist) / Math.max(0.3, deep)
  return [x1 * k, -(y * Math.cos(pitch) + z1 * Math.sin(pitch)) * k, deep]
}

/** A sea of dots in perspective, in even rows so the swell shows. `top` is the horizon. */
const sea = (put: Put, n: number, w: number, top: number, bottom: number) => {
  const far = 7
  const rows = Math.round(Math.sqrt(n * 0.42))
  const cols = Math.ceil(n / rows)
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / cols) / rows
    const d = 1 + (far - 1) * row
    const wx = ((i % cols) / cols - 0.5) * 2 * (1.6 + d * 0.9)
    put((wx * w * 0.36) / (0.35 + d * 0.65), top + (bottom - top) / (d * 1.12 - 0.12) - (bottom - top) * 0.1, (1 - row) * 0.6 - 0.3, KIND.wave, 0.92 - (1 - row) * 0.5,
      [wx, d, (bottom - top) * 0.34 / (0.4 + d * 0.6), 1.55 - Math.min(1, row * 1.6) * 0.75])
  }
}

const makers: Record<string, Maker> = {
  dust: (put, n, w, h) => {
    for (let i = 0; i < n; i++) put(spread(w * 1.1), (rnd() - 0.5) * h * 1.3, spread(1), KIND.still, 0.5)
  },

  name: (put, n, w, h, el) => {
    const css = getComputedStyle(el)
    const pad = 40
    // The heading hangs a little to the left so its ink meets the margin; the dust goes exactly margin to margin.
    const hang = -parseFloat(css.marginLeft)
    const ink = w - hang
    const wide = document.querySelector('.site')!.classList.contains('creator')
    const gap = Math.max(1.5, h * 0.0155)
    let used = 0
    stipple(ink + pad * 2, h + pad * 2, gap, (c) => {
      const t = c as CanvasRenderingContext2D & { letterSpacing: string; fontStretch: string }
      t.font = `600 ${css.fontSize} "Mona Sans Variable"`
      t.fontStretch = wide ? 'expanded' : 'semi-condensed'
      t.letterSpacing = css.letterSpacing
      const text = el.textContent ?? ''
      const box = c.measureText(text)
      const natural = box.actualBoundingBoxLeft + box.actualBoundingBoxRight
      const k = ink / natural
      c.transform(k, 0, 0, 1, pad + box.actualBoundingBoxLeft * k, pad + h * 0.965)
      c.fillText(text, 0, 0)
    }, (x, y, edge) => {
      used++
      const fall = Math.min(0.8, Math.max(0, (y / h + 0.12) * 0.95))
      put(x + hang / 2, y, 0, KIND.still, edge ? fall * 0.7 : fall, [0, 0, gap * (edge ? 1.05 : 1) * (gap < 2 ? 1.2 : 1), 0])
    })
    // Everything the letters don't need becomes the sea.
    const middle = el.getBoundingClientRect().top + scrollY + h / 2
    const words = el.parentElement!.querySelector('.hero-copy')!.getBoundingClientRect().bottom + scrollY
    sea(put, Math.max(0, n - used), innerWidth, Math.max(words + 56, innerHeight * 0.62) - middle, innerHeight * 1.12 - middle)
  },

  // n0th1ng AI: one living ball of dust, then a master feeding four workers.
  ai: (put, n, w, h) => {
    const s = Math.min(w, h)
    ball(put, Math.round(n * 0.78), 0, 0, s * 0.33, 0.42, 0.22)
    for (let i = 0; i < n * 0.22; i++) {
      const g = i % 3
      const a = rnd() * TAU
      const d = s * (0.4 + g * 0.045) + spread(s * 0.012)
      put(0, 0, [-0.35, 0.5, -0.12][g], KIND.ring, 0.7, [d, a, 0.2 + g * 0.06, [0.3, 0.24, 0.16][g]])
    }
  },
  ai2: (put, n, w, h) => {
    const s = Math.min(w, h)
    const mx = -w * 0.29
    ball(put, Math.round(n * 0.3), mx, 0, s * 0.18, 0.12)
    for (let i = 0; i < 4; i++) {
      const y = (i - 1.5) * h * 0.235
      const x = w * 0.16
      ball(put, Math.round(n * 0.09), x, y, s * 0.066, 0.62, 0.5)
      stream(put, Math.round(n * 0.055), mx + s * 0.19, y * 0.16, x - s * 0.085, y, 0.24 + i * 0.03, 0.8, 5, (i < 2 ? -1 : 1) * h * 0.045)
      stream(put, Math.round(n * 0.028), x - s * 0.085, y, mx + s * 0.19, y * 0.16, 0.17, 0.3, 5, (i < 2 ? -1 : 1) * h * 0.075)
    }
  },

  // CitiFlow: a city at night with traffic stuck at the lights, then the green.
  citi: (put, n, w, h) => city(put, n, w, h, false),
  citi2: (put, n, w, h) => city(put, n, w, h, true),

  // V.I.E.W: an eye that follows the cursor, then someone crossing the line.
  eye: (put, n, w, h) => {
    const s = Math.min(w, h * 1.4)
    const a = s * 0.46
    const lid = (t: number, k: number) => Math.pow(Math.cos((t * Math.PI) / 2), 1.25) * s * 0.25 * k
    for (let i = 0; i < n * 0.4; i++) {
      const t = rnd() * 2 - 1
      const k = (i % 2 ? 1 : -1) * (1 + Math.pow(rnd(), 3) * 0.32)
      put(t * a, lid(t, k) + spread(1.5), 0, KIND.still, 0.25)
    }
    const r = s * 0.175
    for (let i = 0; i < n * 0.6; i++) {
      const g = Math.floor(rnd() * 150) / 150
      const ang = g * TAU + spread(0.012)
      const d = i % 5 === 0 ? r + spread(2) : r * (0.42 + 0.58 * Math.pow(rnd(), 0.8) * (0.8 + 0.2 * Math.sin(g * 210)))
      put(Math.cos(ang) * d, Math.sin(ang) * d, 0, KIND.look, 0.5 + rnd() * 0.45, [s * 0.075, 0, 0, 0])
    }
  },
  /** The border as a laser scan: hills in scan lines, a fence of light, and someone on the wrong side. */
  scan: (put, n, w, h) => {
    const cam = camera(Math.min(w * 0.17, h * 0.235), 0, 0.3, 5)
    const drop = h * 0.1
    const hill = (x: number, z: number) =>
      (0.34 * Math.sin(x * 0.9 + z * 0.5) + 0.22 * Math.sin(x * 2.1 - z * 1.3) + 0.1 * Math.sin(x * 4.3 + z * 2.2)) * Math.min(1, Math.abs(z + 1.2) * 0.2 + 0.12) + Math.pow(Math.max(0, z - 2) * 0.2, 2) * (1 + 0.6 * Math.sin(x * 0.7 + 1))
    const ground = Math.round(n * 0.8)
    const rows = 62
    for (let i = 0; i < ground; i++) {
      const row = Math.pow(Math.floor(rnd() * rows) / rows, 1.25)
      const z = -2.6 + row * 12
      const x = (rnd() - 0.5) * (6.4 + row * 13)
      const [px, py] = cam(x, hill(x, z) - 0.55, z)
      const edge = Math.max(0, Math.abs(px) / (w * 0.5) - 0.7) / 0.3
      if (edge > 1) { i--; continue }
      put(px, py + drop, 0, KIND.still, 0.5 + row * 0.35, [Math.min(1, 0.2 + row * 0.5 + rnd() * 0.15 + edge * edge + Math.max(0, (py + drop) / h - 0.3) * 5), 0, 0, 0])
    }
    const along = (t: number): [number, number] => [-1.0 + t * 5.4, -1.9 + t * 9]
    for (let i = 0; i < n * 0.13; i++) {
      const post = i % 4 !== 0
      const t = post ? Math.floor(rnd() * 15) / 14 : rnd()
      const [x, z] = along(t)
      const [px, py] = cam(x, hill(x, z) - 0.55 + (post ? rnd() * 0.85 : 0.85 * [0.45, 0.72, 1][i % 3]), z)
      put(px + spread(1.2), py + drop, 0, KIND.still, 0.92)
    }
    const at: [number, number] = [-1.35, -0.75]
    const feet = hill(...at) - 0.55
    const tall = 1.75
    const px = cam(at[0], feet, at[1])[1] - cam(at[0], feet + tall, at[1])[1]
    const gap = Math.max(1.6, px * 0.0105)
    stipple(300, 600, (gap / px) * 600, figure, (x, y, edge) => {
      const [fx, fy] = cam(at[0] + (x / 600) * tall, feet + (0.5 - y / 600) * tall, at[1])
      put(fx, fy + drop, 0, KIND.still, 0.12, [edge ? 0 : 0.1, 0, gap * 1.05, 0])
    })
    const k = Math.round((n * 0.06) / 8)
    for (const sx of [-1, 1]) for (const sy of [0, 1]) for (let i = 0; i < k * 2; i++) {
      const t = rnd() * 0.26
      const side = i % 2
      const [px, py] = cam(at[0] + sx * (0.56 - (side ? t : 0)), feet + (sy ? tall + 0.12 : -0.08) + (side ? 0 : (sy ? -1 : 1) * t), at[1])
      put(px + spread(1.3), py + drop, 0, KIND.still, 0.92)
    }
  },

  // BIT-Mesh: everyone talks to the server, then to each other.
  mesh: (put, n, w, h) => {
    const s = Math.min(w, h)
    ball(put, Math.round(n * 0.2), 0, 0, s * 0.1, 0.05, 0.5)
    const all = scatter(14, s * 0.44, 1.05)
    all.forEach((p) => {
      dot(put, Math.round((n * 0.24) / 14), p, s * 0.021, 0.3, 0.2)
      link(put, Math.round((n * 0.56) / 14), p, [0, 0, 0], 0.72, 0.2)
    })
  },
  mesh2: (put, n, w, h) => {
    const s = Math.min(w, h)
    for (const side of [-1, 1]) {
      const all = scatter(7, Math.min(s * 0.26, w * 0.2), side > 0 ? 0.6 : 2.2)
      const middle = side * Math.min(s * 0.42, w * 0.27)
      all.forEach((p, i) => {
        dot(put, Math.round((n * 0.36) / 14), p, s * 0.03, i === 0 ? 0.92 : 0.15, 0.2 * side, middle)
        for (const q of [all[(i + 1) % 7], all[(i + 3) % 7]]) link(put, Math.round((n * 0.64) / 28), p, q, 0.72, 0.2 * side, middle)
      })
    }
  },

  // KontrolPanel: traced from the real panel, which then appears on top.
  kontrol: (put, n, _w, _h, el) => {
    const box = el.getBoundingClientRect()
    const edges: { x: number; y: number; w: number; h: number; k: number; r: number }[] = []
    el.querySelectorAll<HTMLElement>('.case, .oled, .keys button, .lamp i').forEach((e) => {
      const b = e.getBoundingClientRect()
      const k = e.classList.contains('case') ? 1.5 : 1
      edges.push({ x: b.left - box.left - box.width / 2, y: b.top - box.top - box.height / 2, w: b.width, h: b.height, r: Math.min(b.height / 2, parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0), k: (b.width + b.height) * k })
    })
    const total = edges.reduce((t, e) => t + e.k, 0)
    for (const e of edges) for (let i = 0; i < (n * e.k) / total; i++) {
      const t = rnd() * (e.w + e.h) * 2
      const along = t < e.w ? [t, 0] : t < e.w + e.h ? [e.w, t - e.w] : t < e.w * 2 + e.h ? [t - e.w - e.h, e.h] : [0, t - e.w * 2 - e.h]
      // Pull corner points onto the corner's curve.
      const cx = Math.min(e.w - e.r, Math.max(e.r, along[0])), cy = Math.min(e.h - e.r, Math.max(e.r, along[1]))
      const far = Math.hypot(along[0] - cx, along[1] - cy)
      if (along[0] !== cx && along[1] !== cy && far) { along[0] = cx + ((along[0] - cx) / far) * e.r; along[1] = cy + ((along[1] - cy) / far) * e.r }
      const loose = i % 6 === 0 ? 14 : 1.4
      put(e.x + along[0] + spread(loose), e.y + along[1] + spread(loose), 0, KIND.still, 0.45, [i % 6 === 0 ? 0.6 : 0, 0, 0, 0])
    }
  },

  // The timeline's structure: a rule for every track, a line for every year, and a dim path where each thread will run.
  threads: (put, n, w, h, el) => {
    const box = el.getBoundingClientRect()
    const x0 = box.left + w / 2, y0 = box.top + h / 2
    const dots: [number, number, number, number, number][] = [] // x, y, tint, dim, size
    const row = (x: number, y: number, length: number, gap: number, tint: number, dim: number, size: number) => {
      for (let d = 0; d <= length; d += gap) dots.push([x - x0 + d, y - y0, tint, dim, size])
    }
    const tracks = [...el.querySelectorAll('.track')].map((t) => t.getBoundingClientRect())
    const foot = tracks[tracks.length - 1].bottom
    for (const t of tracks) row(t.left, t.top, t.width, 4, 0.5, 0.38, 1.6)
    const lanes = el.querySelector('.ruler')!.getBoundingClientRect()
    el.querySelectorAll('.ruler span').forEach((e) => {
      const x = e.getBoundingClientRect().left
      for (let y = lanes.top; y < foot; y += 5) dots.push([x - x0, y - y0, 0.6, y < lanes.bottom ? 0 : 0.5, 1.6])
    })
    el.querySelectorAll('.thread').forEach((e) => {
      const b = e.getBoundingClientRect()
      const y = b.top + 33
      row(b.left, y, b.width, 4.5, 0.72, 0.05, 1.9)
      for (let i = 0; i < 26; i++) {
        const a = rnd() * TAU, d = Math.sqrt(rnd()) * 4
        dots.push([b.left + 3 - x0 + Math.cos(a) * d, y - y0 + Math.sin(a) * d, 0.3, 0, 1.6])
      }
    })
    for (const [x, y, tint, dim, size] of dots) put(x, y, 0, KIND.still, tint, [dim, 0, size, 0])
    // A little dust hangs around the lines. The rest goes dark on arrival, so the lines stay fine.
    for (let i = dots.length; i < n; i++) {
      const [x, y] = dots[i % dots.length]
      const near = i % 9 === 0
      put(x + spread(near ? 16 : 3), y + spread(near ? 16 : 3), 0, KIND.still, 0.8, [near ? 0.8 : 1, 0, 1.4, 0])
    }
  },
  wave: (put, n, w, h, el) => {
    // Always below the last line of contact details.
    const words = el.querySelector('.contact-list')!.getBoundingClientRect().bottom - el.getBoundingClientRect().top - h / 2
    sea(put, n, w, Math.max(words + 64, h * 0.12), h * 0.62)
  },
}

type Vec = [number, number, number]

/** Evenly spread points on a slightly uneven sphere. */
function scatter(count: number, r: number, turn: number): Vec[] {
  return Array.from({ length: count }, (_, i): Vec => {
    const v = 1 - (2 * (i + 0.5)) / count
    const a = i * 2.39996 + turn
    const d = r * (0.88 + 0.12 * Math.sin(i * 5.3))
    return [Math.cos(a) * Math.sqrt(1 - v * v) * d, v * d * 0.92, Math.sin(a) * Math.sqrt(1 - v * v) * d]
  })
}
function dot(put: Put, n: number, [x, y, z]: Vec, r: number, tint: number, speed: number, middle = 0) {
  for (let i = 0; i < n; i++) orbit(put, x + spread(r * 1.5), y + spread(r * 1.5), z + spread(r * 1.5), tint, speed, 0, middle)
}
/** A line whose light runs from one end to the other. */
function link(put: Put, n: number, a: Vec, b: Vec, tint: number, speed: number, middle = 0) {
  const phase = rnd()
  for (let i = 0; i < n; i++) {
    const t = rnd()
    const f = 1.6
    orbit(put, a[0] + (b[0] - a[0]) * t + spread(f), a[1] + (b[1] - a[1]) * t + spread(f), a[2] + (b[2] - a[2]) * t + spread(f), tint, speed, 1 + phase + t, middle)
  }
}

/** Someone walking, drawn 300 x 600. */
function figure(c: CanvasRenderingContext2D) {
  c.lineCap = c.lineJoin = 'round'
  c.beginPath(); c.ellipse(158, 52, 34, 42, 0.1, 0, TAU); c.fill()
  c.beginPath()
  c.moveTo(140, 98); c.bezierCurveTo(98, 108, 92, 140, 96, 190); c.bezierCurveTo(100, 240, 108, 280, 106, 322)
  c.lineTo(202, 322); c.bezierCurveTo(200, 270, 214, 220, 212, 170); c.bezierCurveTo(211, 128, 200, 106, 172, 98); c.fill()
  c.lineWidth = 34
  c.beginPath(); c.moveTo(106, 130); c.quadraticCurveTo(66, 200, 74, 296); c.stroke()
  c.beginPath(); c.moveTo(202, 130); c.quadraticCurveTo(240, 196, 262, 268); c.stroke()
  c.lineWidth = 46
  c.beginPath(); c.moveTo(130, 320); c.quadraticCurveTo(112, 420, 60, 560); c.stroke()
  c.beginPath(); c.moveTo(178, 320); c.quadraticCurveTo(214, 420, 214, 566); c.stroke()
  c.lineWidth = 26
  c.beginPath(); c.moveTo(60, 572); c.lineTo(92, 582); c.moveTo(214, 580); c.lineTo(252, 582); c.stroke()
}

function city(put: Put, n: number, w: number, h: number, go: boolean) {
  const cam = camera(Math.min(w * 0.104, h * 0.155), 0.62, 0.56, 9)
  const low = h * 0.06
  const road = 0.62
  const reach = 4.6
  const at = (x: number, y: number, z: number, tint: number, dim: number, fuzz = 0.6) => {
    const [px, py] = cam(x, y, z)
    // The city fades out before the edge of its stage.
    const edge = Math.max(0, Math.hypot(px / (w * 0.5), py / (h * 0.62)) - 0.62) / 0.38
    put(px + spread(fuzz), py + low, 0, KIND.still, tint, [Math.min(1, dim + edge), 0, 0, 0])
  }
  // Buildings: rows of lit windows on the two sides facing us, and a roof line.
  const lots: [number, number, number][] = []
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const x = sx * (road + 0.75 + i * 1.32), z = sz * (road + 0.75 + j * 1.32)
    const back = (x * Math.sin(0.62) + z * Math.cos(0.62)) / 5
    lots.push([x, z, Math.max(0.16, 1.05 + back * 2.1 + (((i * 7 + j * 5 + (sx > 0 ? 3 : 0)) % 5) - 2) * 0.32)])
  }
  const each = Math.floor((n * 0.52) / lots.length)
  const half = 0.48
  for (const [x, z, tall] of lots) for (let i = 0; i < each; i++) {
    const k = i % 10
    const u = rnd() * 2 - 1
    if (k < 2) {
      const e = Math.floor(rnd() * 4)
      at(x + (e < 2 ? u * half : e === 2 ? half : -half), tall, z + (e < 2 ? (e ? half : -half) : u * half), 0.55, 0.25)
    } else {
      const floor = (Math.floor(rnd() * tall * 7) + 0.6) / 7
      const win = (Math.floor(rnd() * 7) - 3) * 0.145
      const lit = Math.sin(Math.round(x * 13 + win * 40) * 12.9 + Math.round(floor * 7) * 78.2) > 0.1
      if (k < 7) at(x + win, Math.min(tall, floor), z - half, 0.35, lit ? 0.3 : 0.82, 1.2)
      else at(x - half, Math.min(tall, floor), z + win, 0.6, lit ? 0.45 : 0.86, 1.2)
    }
  }
  // Kerbs
  for (let i = 0; i < n * 0.07; i++) {
    const t = road + rnd() * (reach - road)
    const a = i % 2 ? 1 : -1, b = i % 4 < 2 ? 1 : -1
    i % 8 < 4 ? at(a * road, 0, b * t, 0.7, 0.55) : at(b * t, 0, a * road, 0.7, 0.55)
  }
  const lane = road * 0.5
  const path = (k: number, x0: number, z0: number, x1: number, z1: number, speed: number, tint: number) => {
    const [ax, ay] = cam(x0, 0.06, z0), [bx, by] = cam(x1, 0.06, z1)
    stream(put, k, ax, ay + low, bx, by + low, speed, tint, 2.6)
  }
  const cars = (k: number, count: number, spot: (i: number) => [number, number], alongZ: boolean, tint: number) => {
    for (let i = 0; i < k; i++) {
      const [x, z] = spot(Math.floor(rnd() * count))
      const l = (rnd() - 0.5) * 0.46, b = (rnd() - 0.5) * 0.24
      at(x + (alongZ ? b : l), rnd() * 0.15, z + (alongZ ? l : b), tint, 0)
    }
  }
  const k = Math.round(n * 0.4)
  if (go) {
    // Long-exposure headlights one way, tail lights the other.
    path(k * 0.36, lane, -reach, lane, reach, 0.26, 0.05)
    path(k * 0.36, -lane, reach, -lane, -reach, 0.24, 0.9)
    cars(k * 0.14, 2, (i) => [road + 0.4 + i * 0.68, lane], false, 0.1)
    cars(k * 0.14, 2, (i) => [-road - 0.4 - i * 0.68, -lane], false, 0.9)
  } else {
    cars(k * 0.36, 6, (i) => [lane, -road - 0.4 - i * 0.68], true, 0.05)
    cars(k * 0.36, 6, (i) => [-lane, road + 0.4 + i * 0.68], true, 0.9)
    path(k * 0.14, reach, lane, -reach, lane, 0.2, 0.1)
    path(k * 0.14, -reach, -lane, reach, -lane, 0.2, 0.9)
  }
}

export function makeShape(name: string, n: number, el: HTMLElement): Shape {
  const p = new Float32Array(n * 4)
  const m = new Float32Array(n * 4)
  let i = 0
  const list: number[][] = []
  const loose = Math.floor(n * LOOSE)
  const put: Put = (x, y, z = 0, kind = 0, tint = 0, mm) => { list.push([x, y, z, kind + Math.min(0.94, Math.max(0, tint)), ...(mm ?? [0, 0, 0, 0])]) }
  const box = el.getBoundingClientRect()
  ;(makers[name] ?? makers.dust)(put, n - loose, box.width, box.height, el)
  // Shuffle, so when a shape breaks up its particles scatter to every part of the next one.
  for (let a = list.length - 1; a > 0; a--) {
    const b = Math.floor(rnd() * (a + 1))
    ;[list[a], list[b]] = [list[b], list[a]]
  }
  // The first particles are the loose ones; what they hold is never drawn in place.
  for (; i < n; i++) {
    const v = list[Math.max(0, i - loose) % Math.max(1, list.length)] ?? [0, 0, 0, 0, 0, 0, 0, 0]
    p.set(v.slice(0, 4), i * 4)
    m.set(v.slice(4), i * 4)
  }
  return { p, m }
}
