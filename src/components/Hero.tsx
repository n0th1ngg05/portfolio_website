import { hero, now, person, type Side } from '../content'

/** The name always runs edge to edge: tall and narrow for the engineer, low and wide for the creator. */
export function Hero({ side }: { side: Side }) {
  return (
    <section className="hero" id="top">
      <h1 data-field="name">{person.first} {person.last}</h1>
      <div className="hero-copy">
        <div className="hero-lines">
          {(['engineer', 'creator'] as const).map((s) => (
            <p key={s} className="lead" aria-hidden={side !== s}>{hero[s]}</p>
          ))}
        </div>
        <p className="hero-now">{now}</p>
      </div>
    </section>
  )
}
