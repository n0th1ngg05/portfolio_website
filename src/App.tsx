import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Side } from './content'
import { gsap, reducedMotion, ScrollTrigger } from './lib/motion'
import { Field } from './field/Field'
import { usePointerLight } from './lib/pointer'
import { Cursor } from './components/Cursor'
import { TopBar } from './components/TopBar'
import { Dock } from './components/Dock'
import { Hero } from './components/Hero'
import { Engineer } from './components/Engineer'
import { Creator } from './components/Creator'
import { Timeline } from './components/Timeline'
import { Contact } from './components/Contact'

const sideFromUrl = (): Side =>
  new URLSearchParams(location.search).get('side') === 'creator' ? 'creator' : 'engineer'

export function App() {
  const [side, setSide] = useState<Side>(sideFromUrl)
  const work = useRef<HTMLElement>(null)
  const sideRef = useRef(side)
  usePointerLight()

  const show = useCallback((next: Side) => {
    if (next === sideRef.current) return
    sideRef.current = next
    const fast = reducedMotion()

    const swap = () => {
      // In the opening screen, stay put. Deeper in, start the other side's work from its top.
      const deep = scrollY > innerHeight * 0.6
      flushSync(() => setSide(next))
      if (deep && work.current) scrollTo({ top: work.current.offsetTop, behavior: 'instant' })
      ScrollTrigger.refresh()
    }
    gsap.killTweensOf(work.current)
    if (fast) return swap()
    gsap
      .timeline()
      .to(work.current, { opacity: 0, duration: 0.22, ease: 'power1.in', onComplete: swap })
      .to(work.current, { opacity: 1, duration: 0.5, ease: 'power1.out' })
  }, [])

  const choose = (next: Side) => {
    if (next === sideRef.current) return
    const url = new URL(location.href)
    if (next === 'creator') url.searchParams.set('side', 'creator')
    else url.searchParams.delete('side')
    url.hash = ''
    try {
      history.pushState(null, '', url)
    } catch {
      // Some embedded previews don't allow address changes; the switch still works.
    }
    show(next)
  }

  useEffect(() => {
    const back = () => show(sideFromUrl())
    addEventListener('popstate', back)
    document.fonts.ready.then(() => ScrollTrigger.refresh())
    return () => removeEventListener('popstate', back)
  }, [show])

  return (
    <div className={`site ${side}`}>
      <a className="skip" href="#work">Skip to the work</a>
      <Field side={side} />
      <TopBar>
        <Dock side={side} onChange={choose} />
      </TopBar>
      <main>
        <Hero side={side} />
        <section id="work" ref={work} aria-label={side === 'engineer' ? 'Engineering work' : 'Creative work'}>
          {side === 'engineer' ? <Engineer /> : <Creator />}
        </section>
        <Timeline />
        <Contact side={side} />
      </main>
      <Cursor />
    </div>
  )
}
