import { useMemo } from 'react'
import { PageHead } from './ReportView.jsx'
import Chart, { Spark } from './Chart.jsx'
import * as C from '../lib/charts.js'
import { inr, pct, num } from '../lib/format.js'
import { fmtDate } from '../lib/dates.js'
import { sortBy, growth } from '../lib/model.js'

export default function BranchCards({ m, actions, onPick }) {
  const v = useMemo(() => {
    const b = sortBy(m.branches, 'net')
    const src = (id) => m.S.daily.filter((r) => r.b === id && r.date <= m.to).slice(-30).map((r) => r.net)
    return {
      cards: b.map((x) => ({ ...x, spark: src(x.id), g: growth(x.net, x.prev?.net) })),
      bullet: C.bullet(b.map((x) => ({ name: x.name, value: x.net, target: x.target }))),
      bubble: C.bubble(b.map((x) => ({ name: x.name, x: x.visitors, y: x.nm, size: x.net, hot: x.selected })), 'Visitors', 'Net margin', 'num', 'pct', 'inr', 'Net sales'),
      mix: C.share100(b.map((x) => x.name), m.S.categories.map((c) => ({ name: c.name, color: c.id, data: b.map((x) => x.cat[c.id]) }))),
    }
  }, [m])
  return (
    <>
      <PageHead title="Every branch, side by side" sub="Choose a branch to open its dashboard." scope={`${fmtDate(m.from)} to ${fmtDate(m.to)}`} actions={actions} />
      <div className="branches">
        {v.cards.map((b) => (
          <button key={b.id} className={`bcard${b.selected ? ' on' : ''}`} onClick={() => onPick(b.id)}>
            <span className="bname">{b.name}</span><span className="value">{inr(b.net)}</span>
            <span className={`delta ${b.g == null ? '' : b.g >= 0 ? 'good' : 'bad'}`}>{b.g == null ? 'No earlier period' : `${b.g >= 0 ? '+' : ''}${pct(b.g)} on previous period`}</span>
            <Spark data={b.spark} />
            <span className="facts"><span>Target <b>{pct(b.achieved)}</b></span><span>Margin <b>{pct(b.nm)}</b></span><span>Visitors <b>{num(b.visitors)}</b></span></span>
          </button>
        ))}
      </div>
      <div className="charts">
        <section className="cell span4 tall"><h2>Actual against target</h2><p className="sub">Thin bar is actual, wide bar is target</p><Chart option={v.bullet} label="Actual against target by branch" /></section>
        <section className="cell span2 tall"><h2>Visitors and margin</h2><p className="sub">Bubble size is net sales</p><Chart option={v.bubble} label="Visitors and margin by branch" /></section>
        <section className="cell span6"><h2>Category mix</h2><p className="sub">Share of net sales in each branch</p><Chart option={v.mix} label="Category mix by branch" /></section>
      </div>
    </>
  )
}
