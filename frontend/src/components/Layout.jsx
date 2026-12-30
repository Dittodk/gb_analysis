import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, Clock, BadgePercent, Croissant, ClipboardCheck, Footprints, FileText, Target, ChevronDown, Menu, X, Moon, Sun, Store, CalendarDays, LogOut } from 'lucide-react'
import { GROUPS } from '../reports/index.js'
import { PERIODS, fmtDate } from '../lib/dates.js'
import { signOut, usingDummyData } from '../data/api.js'

const SECTIONS = [
  [null, [['/', 'Dashboard', LayoutDashboard]]],
  ['Sales', [['/sales/hourly', 'Hourly sales', Clock], ['/sales/discounts', 'Discounts & refunds', BadgePercent]]],
  ['Product', [['/product/performance', 'Product performance', Croissant]]],
  ['Stock', [['/stock/audit', 'Stock audit', ClipboardCheck]]],
  ['Customer', [['/customer/footfall', 'Footfall & conversion', Footprints]]],
]

export default function Layout({ f, branch, branches, meta, range, theme, setTheme, busy, children }) {
  const { pathname } = useLocation(), [open, setOpen] = useState(false)
  const current = pathname.startsWith('/reports/') ? pathname.split('/')[2] : null
  const [group, setGroup] = useState(current)
  useEffect(() => { setOpen(false); if (current) setGroup(current) }, [pathname, current])
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc)
  }, [])

  return (
    <div className="app">
      <a className="skip" href="#main">Skip to the page</a>
      <aside className={open ? 'side open' : 'side'} id="menu">
        <div className="brand">
          <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true"><path d="M4 23C4 12.5 9 7 16 7s12 5.5 12 16z" fill="#f4a259" /><path d="M10.5 13l2.5 5M15.5 11.500l2.5 5M20.5 13l2 4.5" stroke="#0d2a4d" strokeWidth="1.9" strokeLinecap="round" /></svg>
          <div><strong>Ganga Bakers</strong><span>Business Analysis</span></div>
          <button className="icon close" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>
        <nav aria-label="Main">
          {SECTIONS.map(([title, items]) => (
            <div key={title || 'top'}>
              {title && <h2>{title}</h2>}
              {items.map(([to, label, Icon]) => <NavLink key={to} to={f.link(to)} end><Icon size={18} aria-hidden="true" />{label}</NavLink>)}
            </div>
          ))}
          <h2>Reports</h2>
          <NavLink to={f.link('/reports')} end><FileText size={18} aria-hidden="true" />All reports</NavLink>
          {GROUPS.map((g) => (
            <div key={g.id} className="group">
              <button aria-expanded={group === g.id} onClick={() => setGroup(group === g.id ? null : g.id)}>{g.title}<ChevronDown size={16} aria-hidden="true" /></button>
              {group === g.id && <ul>{g.reports.map((r) => <li key={r.id}><NavLink to={f.link(`/reports/${g.id}/${r.id}`)}>{r.title}</NavLink></li>)}</ul>}
            </div>
          ))}
          <h2>Settings</h2>
          <NavLink to={f.link('/targets')}><Target size={18} aria-hidden="true" />Sales targets</NavLink>
        </nav>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div className="body">
        <header className="top">
          <button className="icon burger" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} aria-controls="menu"><Menu size={22} /></button>
          <label className="pick branch"><Store size={18} aria-hidden="true" /><span className="sr">Branch</span>
            <select value={branch} onChange={(e) => f.setBranch(e.target.value)}>
              <option value="all">All branches</option>
              {branches?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
          <label className="pick"><CalendarDays size={18} aria-hidden="true" /><span className="sr">Period</span>
            <select value={f.period} onChange={(e) => f.set({ period: e.target.value === '30d' ? null : e.target.value, from: e.target.value === 'custom' ? range?.from : null, to: e.target.value === 'custom' ? range?.to : null })}>
              {PERIODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </label>
          {f.period === 'custom' && range && (
            <div className="dates">
              <input type="date" aria-label="From" value={range.from} min={meta.dataStart} max={meta.asOf} onChange={(e) => e.target.value && f.set({ from: e.target.value, to: range.to })} />
              <span>to</span>
              <input type="date" aria-label="To" value={range.to} min={meta.dataStart} max={meta.asOf} onChange={(e) => e.target.value && f.set({ from: range.from, to: e.target.value })} />
            </div>
          )}
          <span className="when">{range && f.period !== 'custom' && (range.from === range.to ? fmtDate(range.to) : `${fmtDate(range.from)} – ${fmtDate(range.to)}`)}</span>
          {usingDummyData && <span className="tag" title="Figures are made up until the webhook API is connected">Dummy data</span>}
          <button className="icon" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Use light colours' : 'Use dark colours'}>{theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}</button>
          {!usingDummyData && <button className="icon" onClick={signOut} aria-label="Sign out" title="Sign out"><LogOut size={20} /></button>}
        </header>
        <main id="main" tabIndex={-1} className={busy ? 'busy' : ''} aria-busy={busy}>{children}</main>
      </div>
    </div>
  )
}
