import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Info, TrendingUp, TrendingDown, Minus, Printer } from 'lucide-react'
import Chart, { Spark } from './Chart.jsx'
import DataTable from './DataTable.jsx'
import { FMT } from '../lib/format.js'
import { fmtDate } from '../lib/dates.js'
import { useFilters } from '../lib/useFilters.js'

/** The signboard at the top of every page */
export function PageHead({ title, sub, scope, actions, children }) {
  return (
    <header className={children ? 'sign tall' : 'sign'}>
      <div className="signrow">
        <div><h1>{title}</h1>{sub && <p>{sub}</p>}{scope && <p className="scope">{scope}</p>}</div>
        <div className="actions">{actions}</div>
      </div>
      {children}
    </header>
  )
}

/** Fills every row of the six-column grid: a wide card sits beside a normal one, and leftovers stretch */
export function pack(charts) {
  const left = [...charts], out = []
  while (left.length) {
    const first = left.shift(), i = left.findIndex((c) => !c.wide === !!first.wide)
    let row
    if (i >= 0) { const mate = left.splice(i, 1)[0]; row = [[first, first.wide ? 4 : 2], [mate, mate.wide ? 4 : 2]] }
    else if (first.wide) row = [[first, 6]]
    else { const r = [first, ...left.splice(0, left.length === 3 ? 1 : 2)]; row = r.map((c) => [c, 6 / r.length]) }
    const tall = row.some(([c]) => c.tall)
    out.push(...row.map(([c, span]) => ({ ...c, span, tall })))
  }
  return out
}

export default function ReportView({ m, report, group, actions, title, sub, sign }) {
  const f = useFilters()
  const v = useMemo(() => report.build(m), [m, report])
  const charts = useMemo(() => pack(v.charts.filter(Boolean)), [v])
  const span = m.from === m.to ? fmtDate(m.to) : `${fmtDate(m.from)} to ${fmtDate(m.to)}`
  const notes = [report.fixed, v.note].filter(Boolean)
  return (
    <>
      <PageHead title={title || report.title} sub={sub || report.desc || group?.title} scope={`${m.branchName}, ${span}`}
        actions={<>{actions}{v.action && <Link className="btn" to={f.link(v.action.to)}>{v.action.label}</Link>}<button className="btn" onClick={() => window.print()}><Printer size={16} aria-hidden="true" />Print</button></>}>{sign}</PageHead>
      {notes.map((n) => <p className="note" key={n}><Info size={16} aria-hidden="true" />{n}</p>)}
      <dl className="kpis" data-n={v.kpis.length}>{v.kpis.map((k) => <Kpi key={k.label} k={k} />)}</dl>
      {v.recs?.length > 0 && <Recommendations recs={v.recs} />}
      {charts.length === 0 && v.empty && <p className="empty">{v.empty}</p>}
      {charts.length === 0 && !v.empty && <p className="empty">Nothing to show for this branch and period.</p>}
      <div className="charts">
        {charts.map((c) => (
          <section key={c.title} className={`cell span${c.span}${c.tall ? ' tall' : ''}`}>
            <h2>{c.title}</h2>{c.sub && <p className="sub">{c.sub}</p>}
            <Chart option={c.option} label={`${c.title}. The figures are in the table below.`} />
          </section>
        ))}
      </div>
      {v.rows.length > 0 && <DataTable title={v.tableTitle || 'Figures'} columns={v.columns} rows={v.rows} file={`${report.title} ${m.branchName} ${m.from} to ${m.to}`} />}
    </>
  )
}

function Kpi({ k }) {
  const has = Number.isFinite(k.prev) && Number.isFinite(k.value) && k.prev !== 0
  const isRate = k.fmt === 'pct'
  const d = has ? (isRate ? k.value - k.prev : (k.value - k.prev) / Math.abs(k.prev)) : null
  const flat = has && Math.abs(d) < 0.0005, good = has && (d > 0) !== !!k.invert
  const Icon = flat ? Minus : d > 0 ? TrendingUp : TrendingDown
  return (
    <div className="kpi">
      <dt>{k.label}</dt>
      <dd className={k.fmt === 'text' ? 'value words' : 'value'}>{FMT[k.fmt](k.value)}</dd>
      {has && <dd className={`delta ${flat ? '' : good ? 'good' : 'bad'}`}><Icon size={15} aria-hidden="true" />{d > 0 ? '+' : d < 0 ? '−' : ''}{Math.abs(d * 100).toFixed(1)}{isRate ? ' pts' : '%'}<span> on previous period</span></dd>}
      {k.note && <dd className="hint">{k.note}</dd>}
      {k.spark && <dd aria-hidden="true"><Spark data={k.spark} /></dd>}
    </div>
  )
}

function Recommendations({ recs }) {
  return (
    <ol className="recs">
      {recs.slice(0, 6).map((r) => (
        <li key={r.title}>
          <span className={`prio ${r.priority.toLowerCase()}`}>{r.priority} priority</span>
          <h2>{r.title}</h2><p>{r.finding}</p>
          <p className="gain">{r.once ? <>Could free about <strong>{FMT.inr(r.impact)}</strong>, one time</> : <>Could add about <strong>{FMT.inr(r.impact)}</strong> a month</>}</p>
        </li>
      ))}
    </ol>
  )
}
