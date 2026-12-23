import { useEffect, useLayoutEffect, useState, type RefObject } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)
export { gsap, ScrollTrigger }

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** How far `p` has travelled between `a` and `b`, eased at both ends. */
export const ramp = (p: number, a: number, b: number) => {
  const t = clamp((p - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Scroll progress (0 to 1) of an element, smoothed. With reduced motion it
 * stays at `still`, the most informative frame of the scene.
 */
export function useProgress(ref: RefObject<HTMLElement | null>, still: number, start = 'top 55%', end = 'bottom 104%') {
  const [p, setP] = useState(() => (reducedMotion() ? still : 0))
  useLayoutEffect(() => {
    if (!ref.current || reducedMotion()) return
    const proxy = { p: 0 }
    const tween = gsap.to(proxy, {
      p: 1,
      ease: 'none',
      onUpdate: () => setP(Math.round(proxy.p * 500) / 500),
      scrollTrigger: { trigger: ref.current, start, end, scrub: 0.5 },
    })
    return () => {
      tween.scrollTrigger?.kill()
      tween.kill()
    }
  }, [ref, start, end])
  return p
}

/** True while the layout is the wide, pinned one. Matches the 900px breakpoint in styles.css. */
export function useWide() {
  const [wide, setWide] = useState(() => matchMedia('(min-width: 901px)').matches)
  useEffect(() => {
    const q = matchMedia('(min-width: 901px)')
    const change = () => setWide(q.matches)
    q.addEventListener('change', change)
    return () => q.removeEventListener('change', change)
  }, [])
  return wide
}
