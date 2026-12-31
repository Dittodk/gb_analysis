import { inr } from '../lib/format.js'
import { sortBy } from '../lib/model.js'

/** The branches standing along the signboard. Bar height is net sales, from zero. Picking the chosen one again shows all. */
export default function Counter({ m, onPick }) {
  const list = sortBy(m.branches, 'net'), top = Math.max(...list.map((b) => b.net), 1)
  return (
    <ul className="counter" aria-label="Net sales by branch">
      {list.map((b) => {
        const on = !m.isAll && b.selected
        return (
          <li key={b.id}>
            <button aria-pressed={on} className={m.isAll || on ? '' : 'off'} onClick={() => onPick(on ? 'all' : b.id)} title={on ? 'Show all branches' : `Show ${b.name}`}>
              <span className="who">{b.name}</span><span className="amt">{inr(b.net)}</span>
              <span className="loaf" aria-hidden="true"><i style={{ '--s': Math.max(0, b.net) / top }} /></span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
