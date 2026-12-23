import { useEffect, useRef } from 'react'
import type { Side } from '../content'
import { clamp, mix, reducedMotion } from '../lib/motion'
import { fragment, vertex } from './shader'
import { makeShape, type Shape } from './shapes'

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
  /** scroll positions between which the previous shape turns into this one */
  from: number
  to: number
  glow: number
}
const GLOW: Record<string, number> = { dust: 0.2, kontrol: 0.42 }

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
 * say which shapes it takes there; scrolling carries it from one to the next.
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
    const N = small ? 18000 : 56000
    const u = (n: string) => gl.getUniformLocation(program, n)
    const loc = {
      res: u('uRes'), o0: u('uO0'), o1: u('uO1'), look: u('uLook'), mouse: u('uMouse'), blast: u('uBlast'), mix: u('uMix'),
      time: u('uTime'), dpr: u('uDpr'), g0: u('uG0'), g1: u('uG1'), side: u('uSide'), scroll: u('uScroll'), small: u('uSmall'), grain: u('uGrain'),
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
    buffer('aS', Float32Array.from({ length: N * 4 }, () => Math.random()))
    const load = (slot: 0 | 1, s: Shape) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, slot ? b.p1 : b.p0)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.p)
      gl.bindBuffer(gl.ARRAY_BUFFER, slot ? b.m1 : b.m0)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.m)
    }

    let stops: Stop[] = []
    let cache = new Map<number, Shape>()
    let loaded = [-1, -1]
    let place = 0 // which stop the dust is at, with the fraction of the way to the next
    // On load, and when the side changes, the dust gathers from a scatter instead of following the scroll.
    let gather = { on: true, t: 0 }
    let time = 0, last = 0, built = 0, raf = 0, shownSide = sideRef.current === 'creator' ? 1 : 0
    const mouse = { x: -999, y: -999, tx: -999, ty: -999, on: 0, ton: 0 }
    const look = { x: 0, y: 0 }
    const blast = { x: 0, y: 0, t: 0 }
    let still0 = ''

    const measure = () => {
      const vh = innerHeight
      const wide = innerWidth > 900 && !still
      stops = []
      for (const el of document.querySelectorAll<HTMLElement>('[data-field]')) {
        const names = el.dataset.field!.split(' ')
        const scene = el.closest<HTMLElement>('.scene')
        const box = el.getBoundingClientRect()
        const middle = box.top + scrollY + box.height / 2
        names.forEach((shape, i) => {
          let from = middle - vh * 1.12
          let to = middle - vh * 0.62
          if (scene && wide) {
            const top = scene.getBoundingClientRect().top + scrollY
            const room = scene.offsetHeight - vh
            from = i ? top + room * 0.36 : top - vh * 0.9
            to = i ? top + room * 0.62 : top - vh * 0.08
          } else if (i) {
            from = middle - vh * 0.54
            to = middle - vh * 0.34
          }
          stops.push({ el, shape, from, to, glow: GLOW[shape] ?? 1 })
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
      let at = 0
      for (let i = 1; i < stops.length; i++) {
        const t = clamp((scrollY - stops[i].from) / (stops[i].to - stops[i].from))
        if (t <= 0) break
        at = i - 1 + t
      }
      return at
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
      let i: number, t: number, o0: [number, number], g0: number
      if (gather.on) {
        // from a loose cloud into whatever belongs here
        i = Math.round(goal)
        if (loaded[1] !== i || loaded[0] !== -2) {
          load(0, makeShape('dust', N, document.documentElement))
          load(1, shape(i))
          loaded = [-2, i]
        }
        gather.t = still ? 1 : Math.min(1, gather.t + dt / 2.1)
        t = 1 - Math.pow(1 - gather.t, 2.2)
        o0 = [innerWidth / 2, innerHeight / 2]
        g0 = 0.5 * clamp(gather.t * 4)
        place = i
        if (gather.t >= 1) { gather.on = false; loaded = [-1, -1] }
        draw(i, t, o0, g0, stops[i].glow)
      } else {
        if (Math.abs(goal - place) > 2) place = goal - Math.sign(goal - place) * 0.9
        place = still ? Math.round(goal) : mix(place, goal, 1 - Math.pow(0.0009, dt))
        if (Math.abs(goal - place) < 0.0004) place = goal
        i = Math.min(Math.floor(place), Math.max(0, stops.length - 2))
        t = place - i
        const j = Math.min(i + 1, stops.length - 1)
        if (loaded[0] !== i) { load(0, shape(i)); loaded[0] = i }
        if (loaded[1] !== j) { load(1, shape(j)); loaded[1] = j }
        draw(j, t, centre(i), stops[i].glow, stops[j].glow)
        // While nothing moves, work out the shapes further down so scrolling never waits for one.
        if (place === goal && ms - built > 140) {
          const next = stops.findIndex((_, n) => !cache.has(n))
          if (next >= 0) shape(next)
          built = ms
        }
      }

      function draw(to: number, amount: number, from: [number, number], glow0: number, glow1: number) {
        const k = 1 - Math.pow(0.0015, dt)
        mouse.x = mix(mouse.x, mouse.tx, k)
        mouse.y = mix(mouse.y, mouse.ty, k)
        mouse.on = mix(mouse.on, mouse.ton, k * 0.5)
        const o1 = centre(to)
        // How much of the name is standing: lets a ghost of the real letters glow behind the dust.
        const name = stops[to].shape === 'name' ? amount : to === 1 && !gather.on ? 1 - amount : 0
        document.documentElement.style.setProperty('--formed', clamp(name * 2.5 - 1.5).toFixed(2))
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
        gl!.drawArrays(gl!.POINTS, 0, N)
      }
    }

    const start = () => {
      measure()
      gather = { on: true, t: 0 }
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
      settle = window.setTimeout(() => { measure(); place = wanted() }, 160)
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
    }
    // Pages grow and shrink as content settles; keep the stops where the sections really are.
    const ro = new ResizeObserver(() => {
      const before = cache, was = loaded, count = stops.length
      measure()
      if (stops.length === count) { cache = before; loaded = was }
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
