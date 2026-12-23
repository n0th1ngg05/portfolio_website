import { person, type Side } from '../content'

export function Contact({ side }: { side: Side }) {
  return (
    <section className="contact" id="contact" data-field="wave">
      <div className="wrap">
        <h2>{side === 'engineer' ? 'Got a system to build?' : 'Got a stage to light?'}</h2>
        <div className="contact-main">
          <a className="button" href={`mailto:${person.email}`}>Email me</a>
          <a className="button button-quiet" href={person.whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>
          <a className="button button-quiet" href={person.resume} download>Download resume</a>
        </div>
        <ul className="contact-list">
          <li><a href={`mailto:${person.email}`}>{person.email}</a></li>
          <li><a href={person.phoneHref}>{person.phone}</a></li>
          <li><a href={person.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
          <li><a href={person.github} target="_blank" rel="noreferrer">GitHub</a></li>
          <li><a href={person.instagram} target="_blank" rel="noreferrer">Instagram</a></li>
          <li>Kolkata, India</li>
        </ul>
      </div>
    </section>
  )
}
