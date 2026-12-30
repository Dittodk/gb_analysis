import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { GROUPS } from '../reports/index.js'
import { PageHead } from './ReportView.jsx'

export default function ReportsIndex({ f }) {
  const [q, setQ] = useState(''), s = q.trim().toLowerCase()
  const groups = GROUPS.map((g) => ({ ...g, reports: g.reports.filter((r) => !s || `${r.title} ${g.title}`.toLowerCase().includes(s)) })).filter((g) => g.reports.length)
  const total = GROUPS.reduce((n, g) => n + g.reports.length, 0)
  return (
    <>
      <PageHead title="All reports" sub={`${total} reports in ${GROUPS.length} groups`} actions={<label className="find"><Search size={16} aria-hidden="true" /><span className="sr">Find a report</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a report" /></label>} />
      <div className="index">
        {groups.map((g) => <section key={g.id} className="card"><h2>{g.title}</h2><ul>{g.reports.map((r) => <li key={r.id}><Link to={f.link(`/reports/${g.id}/${r.id}`)}>{r.title}</Link></li>)}</ul></section>)}
        {groups.length === 0 && <p className="empty">No report matches “{q}”.</p>}
      </div>
    </>
  )
}
