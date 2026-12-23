import { useEffect } from 'react'

/** Anything marked `data-light` learns where the cursor is (--mx, --my), so CSS can shine a light there. */
export function usePointerLight() {
  useEffect(() => {
    if (!matchMedia('(hover: hover)').matches) return
    let raf = 0
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const el = (e.target as Element | null)?.closest?.<HTMLElement>('[data-light]')
        if (!el) return
        const b = el.getBoundingClientRect()
        el.style.setProperty('--mx', `${((e.clientX - b.left) / b.width) * 100}%`)
        el.style.setProperty('--my', `${((e.clientY - b.top) / b.height) * 100}%`)
      })
    }
    addEventListener('pointermove', move, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('pointermove', move)
    }
  }, [])
}
