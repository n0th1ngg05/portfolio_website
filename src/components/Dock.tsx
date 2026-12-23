import type { Side } from '../content'

const options: { side: Side; label: string }[] = [
  { side: 'engineer', label: 'Engineer' },
  { side: 'creator', label: 'Creator' },
]

export function Dock({ side, onChange }: { side: Side; onChange: (s: Side) => void }) {
  return (
    <div className="dock glass" role="group" aria-label="Choose which side of Humza’s work to see">
      <span className="dock-thumb" aria-hidden />
      {options.map((o) => (
        <button key={o.side} type="button" aria-pressed={side === o.side} onClick={() => onChange(o.side)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
