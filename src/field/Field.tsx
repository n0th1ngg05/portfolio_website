import { useEffect, useRef } from 'react'
import type { Side } from '../content'
import { clamp, mix, reducedMotion } from '../lib/motion'
import { fragment, vertex } from './shader'
import { LOOSE, makeShape, type Shape } from './shapes'

/** Tells the stylesheet whether the dust is drawing things, so plain fallbacks can show if it isn't. */
export const fieldWorks = (() => {
  try {
    return !!document.createElement('canvas').getContext('webgl')
  } catch {
    return false
  }
})()
document.documentElement.classList.toggle('field', fieldWorks)

type Stop = {
  el: HTMLElement
  shape: string
  /** the scroll position from which this is the shape to be */
  at: number
  glow: number
}
const GLOW: Record<string, number> = { dust: 0.09, kontrol: 0.42 }

function compile(gl: WebGLRenderingContext) {
  const program = gl.createProgram()!
  for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
    gl.attachShader(program, s)
  }
  gl.linkProgram(program)
  return program
}

/**
 * One cloud of dust for the whole page. Elements marked `data-field="a b"`
 * say which shapes it takes there. Scrolling only chooses the shape: the change itself always
 * plays to the end, so wherever someone stops, the dust is something and never a half-made cloud.
 */
export function Field({ side }: { side: Side }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const rebuild = useRef<(() => void) | null>(null)
  const sideRef = useRef(side)

  useEffect(() => {
    if (sideRef.current === side) return
    sideRef.current = side
    rebuild.current?.()
  }, [side])

  useEffect(() => {
    const canvas = ref.current
    const gl = canvas?.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true })
    if (!canvas || !gl) return
    const program = compile(gl)
    gl.useProgram(program)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    const still = reducedMotion()
    const small = innerWidth < 760
    const N = small ? 20000 : 60000
    const u = (n: string) => gl.getUniformLocation(program, n)
    const loc = {
      res: u('uRes'), o0: u('uO0'), o1: u('uO1'), look: u('uLook'), mouse: u('uMouse'), blast: u('uBlast'), mix: u('uMix'),
      time: u('uTime'), dpr: u('uDpr'), g0: u('uG0'), g1: u('uG1'), side: u('uSide'), scroll: u('uScroll'), halo: u('uHalo'), flare: u('uFlare'), small: u('uSmall'), grain: u('uGrain'),
    }
    const buffer = (name: string, data: Float32Array | null) => {
      const b = gl.createBuffer()!
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
      else gl.bufferData(gl.ARRAY_BUFFER, N * 16, gl.DYNAMIC_DRAW)
      const at = gl.getAttribLocation(program, name)
      gl.enableVertexAttribArray(at)
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 0, 0)
      return b
    }
    const b = { p0: buffer('aP0', null), m0: buffer('aM0', null), p1: buffer('aP1', null), m1: buffer('aM1', null) }
    // Four random numbers each. The fourth marks the loose ones, which come first (see makeShape).
    const loose = Math.floor(N * LOOSE)
    buffer('aS', Float32Array.from({ length: N * 4 }, (_, i) => {
      const own = Math.floor(i / 4)
      return i % 4 < 3 ? Math.random() : own < loose ? Math.random() * 0.083 : 0.084 + Math.random() * 0.9
    }))
    const load = (slot: 0 | 1, s: Shape) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, slot ? b.p1 : b.p0)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.p)
      gl.bindBuffer(gl.ARRAY_BUFFER, slot ? b.m1 : b.m0)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.m)
    }

    let stops: Stop[] = []
    let cache = new Map<number, Shape>()
    let loaded = [-1, -1]
    // The change being played: from stop `a` (CLOUD: a loose scatter) to stop `b`, `t` of the way.
    const CLOUD = -2
    let play = { a: CLOUD, b: 0, t: 0 }
    // An element hears `formed` when the dust has finished its shape, so what follows can wait for it.
    let told = -1
    let time = 0, last = 0, built = 0, raf = 0, shownSide = sideRef.current === 'creator' ? 1 : 0
    const mouse = { x: -999, y: -999, tx: -999, ty: -999, on: 0, ton: 0 }
    const look = { x: 0, y: 0 }
    const blast = { x: 0, y: 0, t: 0 }
    let still0 = ''

    const measure = () => {
      const vh = innerHeight
      stops = []
      for (const el of document.querySelectorAll<HTMLElement>('[data-field]')) {
        const box = el.getBoundingClientRect()
        const middle = box.top + scrollY + box.height / 2
        const stage = el.closest<HTMLElement>('.stage')
        el.dataset.field!.split(' ').forEach((shape, i) => {
          let at = i ? middle - vh * 0.46 : middle - vh * +(el.dataset.from ?? 0.9)
          if (stage) {
            // On the stage every step gets an equal share of the scroll. The same sum is in Stage.
            const top = stage.getBoundingClientRect().top + scrollY
            const step = +el.dataset.step! + i
            at = step ? top + ((stage.offsetHeight - vh) * step) / +stage.dataset.steps! : top - vh * 0.5
          }
          stops.push({ el, shape, at, glow: GLOW[shape] ?? 1 })
        })
      }
      cache = new Map()
      loaded = [-1, -1]
    }
    const shape = (i: number) => {
      let s = cache.get(i)
      if (!s) cache.set(i, (s = makeShape(stops[i].shape, N, stops[i].el)))
      return s
    }
    const wanted = () => {
      let i = 0
      while (i + 1 < stops.length && scrollY >= stops[i + 1].at) i++
      return i
    }
    const centre = (i: number): [number, number] => {
      const r = stops[i].el.getBoundingClientRect()
      return [r.left + r.width / 2, r.top + r.height / 2]
    }

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75)
      canvas.width = Math.round(canvas.clientWidth * dpr)
      canvas.height = Math.round(canvas.clientHeight * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform1f(loc.dpr, dpr)
      gl.uniform2f(loc.res, canvas.clientWidth, canvas.clientHeight)
      gl.uniform1f(loc.small, small ? 1 : 0)
      // The same number of dots has to fill bigger shapes on a bigger screen.
      gl.uniform1f(loc.grain, small ? 0.8 : clamp(innerWidth / 1440, 1, 1.7))
    }

    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame)
      if (!stops.length) return
      const dt = Math.min((ms - last) / 1000 || 0, 0.05)
      last = ms
      if (!still) time += dt

      const goal = wanted()
      if (still) play = { a: goal, b: goal, t: 1 }
      else if (play.t >= 1 && goal !== play.b) play = { a: play.b, b: goal, t: 0 }
      if (play.t < 1) {
        // Turning back plays the change backwards; wanting something else hurries it along.
        const back = goal === play.a
        const hurry = !back && goal !== play.b ? 2.6 : 1
        play.t += ((back ? -1 : 1) * hurry * dt) / (play.a === CLOUD ? 2.1 : stops[play.b].shape === 'threads' ? 2 : 1.35)
        if (play.t <= 0 && back) play = { a: goal, b: goal, t: 1 }
        play.t = clamp(play.t)
      }
      const { a, b: to, t } = play
      if (t < 1) told = -1
      else if (told !== to) stops[(told = to)].el.dispatchEvent(new Event('formed'))
      if (a === CLOUD ? loaded[0] !== CLOUD : loaded[0] !== a && t < 1) {
        load(0, a === CLOUD ? makeShape('dust', N, document.documentElement) : shape(a))
        loaded[0] = a
      }
      if (loaded[1] !== to) { load(1, shape(to)); loaded[1] = to }
      if (a === CLOUD) draw(to, 1 - Math.pow(1 - t, 2.2), [innerWidth / 2, innerHeight / 2], 0.5 * clamp(t * 4), stops[to].glow)
      else draw(to, t, centre(a), stops[a].glow, stops[to].glow)
      // While nothing moves, work out the shapes further down so scrolling never waits for one.
      if (t >= 1 && ms - built > 140) {
        const next = stops.findIndex((_, n) => !cache.has(n))
        if (next >= 0) shape(next)
        built = ms
      }

      function draw(to: number, amount: number, from: [number, number], glow0: number, glow1: number) {
        const k = 1 - Math.pow(0.0015, dt)
        mouse.x = mix(mouse.x, mouse.tx, k)
        mouse.y = mix(mouse.y, mouse.ty, k)
        mouse.on = mix(mouse.on, mouse.ton, k * 0.5)
        const o1 = centre(to)
        const eye = amount > 0.5 ? o1 : from
        // The eye looks at the cursor, or wanders if there isn't one.
        const lx = mouse.ton ? clamp((mouse.tx - eye[0]) / 420, -1, 1) : Math.sin(time * 0.6) * 0.7
        const ly = mouse.ton ? clamp((mouse.ty - eye[1]) / 420, -1, 1) : Math.sin(time * 0.37) * 0.35
        look.x = mix(look.x, lx, k * 0.6)
        look.y = mix(look.y, ly, k * 0.6)
        shownSide = still ? (sideRef.current === 'creator' ? 1 : 0) : clamp(shownSide + (sideRef.current === 'creator' ? 1 : -1) * dt / 1.1)
        if (blast.t) blast.t = blast.t > 1.5 ? 0 : blast.t + dt
        if (still) {
          const key = [scrollY, to, amount, shownSide, innerWidth].join()
          if (key === still0) return
          still0 = key
        }
        gl!.clearColor(0, 0, 0, 0)
        gl!.clear(gl!.COLOR_BUFFER_BIT)
        gl!.uniform2f(loc.o0, from[0], from[1])
        gl!.uniform2f(loc.o1, o1[0], o1[1])
        gl!.uniform1f(loc.g0, glow0)
        gl!.uniform1f(loc.g1, glow1)
        gl!.uniform1f(loc.mix, amount)
        gl!.uniform1f(loc.time, time)
        gl!.uniform1f(loc.side, shownSide)
        gl!.uniform1f(loc.scroll, scrollY / innerHeight)
        gl!.uniform2f(loc.look, look.x, look.y)
        gl!.uniform3f(loc.mouse, mouse.x, mouse.y, still ? 0 : mouse.on)
        gl!.uniform3f(loc.blast, blast.x, blast.y, blast.t)
        gl!.uniform1f(loc.flare, stops[to].shape === 'threads' ? 0.85 : 0)
        gl!.uniform1f(loc.halo, 0)
        gl!.drawArrays(gl!.POINTS, 0, N)
        // Again with a few big, faint ones: the light hanging around the shape.
        gl!.uniform1f(loc.halo, 1)
        gl!.drawArrays(gl!.POINTS, loose, Math.floor(N / 14))
      }
    }

    const start = () => {
      measure()
      play = { a: CLOUD, b: wanted(), t: 0 }
    }
    rebuild.current = () => requestAnimationFrame(start)
    let width = innerWidth
    let settle = 0
    const onResize = () => {
      resize()
      clearTimeout(settle)
      // Phones resize when the address bar hides; only a new width needs new shapes.
      if (innerWidth === width && small) return
      width = innerWidth
      settle = window.setTimeout(() => { measure(); const i = wanted(); play = { a: i, b: i, t: 1 } }, 160)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      if (!mouse.ton) { mouse.x = e.clientX; mouse.y = e.clientY }
      mouse.tx = e.clientX
      mouse.ty = e.clientY
      mouse.ton = 1
    }
    const press = (e: PointerEvent) => {
      if (still) return
      blast.x = e.clientX
      blast.y = e.clientY
      blast.t = 0.01
    }
    const leave = () => (mouse.ton = 0)
    const visible = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden) raf = requestAnimationFrame(frame)
    }
    const lost = (e: Event) => {
      e.preventDefault()
      cancelAnimationFrame(raf)
      document.documentElement.classList.remove('field')
      for (const s of stops) s.el.dispatchEvent(new Event('formed'))
    }
    // Pages grow and shrink as content settles; keep the stops where the sections really are.
    const ro = new ResizeObserver(() => {
      const before = cache, was = loaded, count = stops.length
      measure()
      if (stops.length === count) { cache = before; loaded = was }
      else { const i = wanted(); play = { a: i, b: i, t: 1 } }
    })

    resize()
    document.fonts.load('540 100px "Mona Sans Variable"').then(() => {
      start()
      raf = requestAnimationFrame(frame)
      ro.observe(document.querySelector('main')!)
    })
    // Watch the canvas itself: on phones it can change width without the window saying so.
    const sized = new ResizeObserver(onResize)
    sized.observe(canvas)
    addEventListener('pointermove', move, { passive: true })
    addEventListener('pointerdown', press, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    document.addEventListener('visibilitychange', visible)
    canvas.addEventListener('webglcontextlost', lost)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      sized.disconnect()
      removeEventListener('pointermove', move)
      removeEventListener('pointerdown', press)
      document.documentElement.removeEventListener('pointerleave', leave)
      document.removeEventListener('visibilitychange', visible)
      canvas.removeEventListener('webglcontextlost', lost)
    }
  }, [])

  return fieldWorks ? <canvas ref={ref} className="field-canvas" aria-hidden /> : null
}
