import { useMemo, useState } from 'react'
import { Download, ArrowUp, ArrowDown, Search } from 'lucide-react'
import { FMT } from '../lib/format.js'
import { fmtDate } from '../lib/dates.js'

const show = (c, v) => (v == null ? '–' : c.fmt === 'date' ? fmtDate(v) : FMT[c.fmt](v))
const isText = (c) => c.fmt === 'text' || c.fmt === 'date'
const PAGE = 15

export default function DataTable({ title, columns, rows, file }) {
  const [q, setQ] = useState(''), [sort, setSort] = useState(null), [page, setPage] = useState(0)
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    let r = s ? rows.filter((x) => columns.some((c) => isText(c) && show(c, x[c.key]).toString().toLowerCase().includes(s))) : rows
    if (sort) r = [...r].sort((a, b) => { const x = a[sort.key], y = b[sort.key]; if (x == null) return 1; if (y == null) return -1; return sort.dir * (typeof x === 'string' ? x.localeCompare(y) : x - y) })
    return r
  }, [rows, columns, q, sort])
  const pages = Math.max(1, Math.ceil(list.length / PAGE)), at = Math.min(page, pages - 1)
  const totals = columns.some((c) => c.total) && list.length > 1

  function download() {
    // A leading apostrophe stops spreadsheets running a name such as "=cmd" as a formula
    const cell = (c, v) => { if (v == null) return ''; if (!isText(c)) return c.fmt === 'pct' ? (v * 100).toFixed(2) : String(Math.round(v * 100) / 100); const s = String(v); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"` }
    const text = [columns.map((c) => `"${c.label}${c.fmt === 'pct' ? ' (%)' : ''}"`).join(','), ...list.map((r) => columns.map((c) => cell(c, r[c.key])).join(','))].join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv' })); a.download = `${file.replace(/[^\w &-]/g, '')}.csv`; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const clickSort = (c) => { setSort((s) => (s?.key === c.key ? { key: c.key, dir: -s.dir } : { key: c.key, dir: isText(c) ? 1 : -1 })); setPage(0) }

  return (
    <section className="card table">
      <div className="bar"><h2>{title}</h2>
        {rows.length > 8 && <label className="find"><Search size={16} aria-hidden="true" /><span className="sr">Search the table</span><input value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} placeholder="Search" /></label>}
        <button className="btn" onClick={download}><Download size={16} aria-hidden="true" />Download CSV</button>
      </div>
      <div className="scroll" tabIndex={0} role="region" aria-label={title}>
        <table>
          <thead><tr>{columns.map((c) => <th key={c.key} className={isText(c) ? '' : 'n'} aria-sort={sort?.key === c.key ? (sort.dir > 0 ? 'ascending' : 'descending') : undefined}><button onClick={() => clickSort(c)}>{c.label}{sort?.key === c.key && (sort.dir > 0 ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}</button></th>)}</tr></thead>
          <tbody>
            {list.slice(at * PAGE, (at + 1) * PAGE).map((r, i) => <tr key={at * PAGE + i} className={r.strong ? 'strong' : r.selected ? 'sel' : ''}>{columns.map((c) => <td key={c.key} className={isText(c) ? '' : 'n'}>{show(c, r[c.key])}</td>)}</tr>)}
            {list.length === 0 && <tr><td colSpan={columns.length}>Nothing matches “{q}”.</td></tr>}
          </tbody>
          {totals && <tfoot><tr>{columns.map((c, i) => <td key={c.key} className={isText(c) ? '' : 'n'}>{c.total ? show(c, list.reduce((s, r) => s + (r[c.key] || 0), 0)) : i === 0 ? 'Total' : ''}</td>)}</tr></tfoot>}
        </table>
      </div>
      {pages > 1 && <div className="pager"><span>{at * PAGE + 1}–{Math.min(list.length, (at + 1) * PAGE)} of {list.length.toLocaleString('en-IN')}</span><button className="btn" disabled={at === 0} onClick={() => setPage(at - 1)}>Previous</button><button className="btn" disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next</button></div>}
    </section>
  )
}
