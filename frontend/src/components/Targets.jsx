import { CalendarDays } from 'lucide-react'
import Select from './Select.jsx'
import { useMemo, useState } from 'react'
import { PageHead } from './ReportView.jsx'
import { saveTargets, usingDummyData } from '../data/api.js'
import { addMonths, fmtMonth, fyStartYear, fyLabel } from '../lib/dates.js'
import { inr } from '../lib/format.js'

export default function Targets({ m, onSaved }) {
  const { S } = m, now = fyStartYear(S.asOf)
  const [fy, setFy] = useState(now), [edits, setEdits] = useState({}), [state, setState] = useState(null), [up, setUp] = useState('10')
  const months = Array.from({ length: 12 }, (_, i) => addMonths(`${fy}-04`, i))
  const branches = S.branches.filter((b) => m.ids.includes(b.id))
  const actual = useMemo(() => { const o = {}; for (const r of S.daily) { const k = `${r.b}|${r.date.slice(0, 7)}`; o[k] = (o[k] || 0) + r.net } return o }, [S])
  const value = (k) => edits[k] ?? (S.targets[k] != null ? String(S.targets[k]) : '')
  const valid = (v) => v === '' || (/^\d+$/.test(v) && +v <= 1e10)
  const changed = Object.keys(edits), broken = changed.some((k) => !valid(edits[k]))

  function fill() {
    const next = { ...edits}, g = 1 + Number(up) / 100
    for (const b of branches) for (const mo of months) { const last = actual[`${b.id}|${addMonths(mo, -12)}`], full = addMonths(mo, -12) < S.asOf.slice(0, 7); if (last && full) next[`${b.id}|${mo}`] = String(Math.round(last * g / 1000) * 1000) }
    setEdits(next); setState(null)
  }
  async function save(e) {
    e.preventDefault(); setState('saving')
    try { await saveTargets(Object.fromEntries(changed.map((k) => [k, Number(edits[k] || 0)]))); setEdits({}); setState('saved'); onSaved() } catch (err) { setState(err.message) }
  }
  return (
    <form onSubmit={save}>
      <PageHead title="Sales targets" sub={`Monthly net sales target for each branch, in rupees.${usingDummyData ? ' Saved in this browser until the API is connected.' : ''}`}
        actions={<><Select label="Financial year" icon={CalendarDays} value={fy} onChange={setFy} options={[now - 1, now, now + 1].map((y) => [y, fyLabel(y)])} />
          <button className="btn primary" disabled={!changed.length || broken || state === 'saving'}>{state === 'saving' ? 'Saving…' : 'Save targets'}</button></>} />
      <div className="fillbar"><label htmlFor="up">Set from last year’s sales plus</label><input id="up" type="number" min="-50" max="200" value={up} onChange={(e) => setUp(e.target.value)} />%<button type="button" className="btn" onClick={fill} disabled={up === '' || !Number.isFinite(+up)}>Fill in</button>
        <span role="status">{state === 'saved' && !changed.length ? 'Targets saved.' : changed.length ? `${changed.length} unsaved ${changed.length === 1 ? 'change' : 'changes'}` : state && state !== 'saving' && state !== 'saved' ? state : ''}</span></div>
      {broken && <p className="note" role="alert">Targets must be whole rupees, without commas or signs.</p>}
      <section className="card table"><div className="scroll">
        <table className="targets"><thead><tr><th>Branch</th>{months.map((x) => <th key={x} className="n">{fmtMonth(x)}</th>)}<th className="n">Year</th></tr></thead>
          <tbody>{branches.map((b) => <tr key={b.id}><td>{b.name}</td>{months.map((x) => { const k = `${b.id}|${x}`; return <td key={x}><input inputMode="numeric" aria-label={`${b.name}, ${fmtMonth(x)}`} aria-invalid={!valid(value(k))} className={k in edits ? 'edited' : ''} value={value(k)} onChange={(e) => { setEdits({ ...edits, [k]: e.target.value.trim() }); setState(null) }} /></td> })}<td className="n">{inr(months.reduce((s, x) => s + (Number(value(`${b.id}|${x}`)) || 0), 0))}</td></tr>)}</tbody>
        </table></div></section>
    </form>
  )
}
