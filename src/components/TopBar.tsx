import { useEffect, useState, type ReactNode } from 'react'
import { person } from '../content'

/** The switch sits in the middle so it never covers the page. The small name appears once the big one has scrolled away. */
export function TopBar({ children }: { children: ReactNode }) {
  const [past, setPast] = useState(false)
  useEffect(() => {
    const check = () => setPast(scrollY > innerHeight * 0.45)
    check()
    addEventListener('scroll', check, { passive: true })
    return () => removeEventListener('scroll', check)
  }, [])
  return (
    <header className={`topbar ${past ? 'past' : ''}`}>
      <a href="#top" className="topbar-name" tabIndex={past ? 0 : -1} aria-hidden={!past}>{person.first} {person.last}</a>
      {children}
      <nav aria-label="Page">
        <a href="#work">Work</a>
        <a href="#timeline">Timeline</a>
        <a href={person.resume} target="_blank" rel="noreferrer">Resume</a>
        <a href="#contact">Contact</a>
      </nav>
    </header>
  )
}
