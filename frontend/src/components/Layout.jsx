import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, Clock, BadgePercent, Croissant, ClipboardCheck, Footprints, FileText, Target, ChevronDown, Menu, X, Moon, Sun, Store, CalendarDays, LogOut } from 'lucide-react'
import { GROUPS } from '../reports/index.js'
import { PERIODS } from '../lib/dates.js'
import Select from './Select.jsx'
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
          <img src="/logo.png" alt="" width="56" height="56" />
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
          <Select className="branch" label="Branch" icon={Store} value={branch} onChange={f.setBranch} options={[['all', 'All branches'], ...(branches || []).map((b) => [b.id, b.name])]} />
          <Select label="Period" icon={CalendarDays} value={f.period} options={PERIODS}
            onChange={(p) => f.set({ period: p === '30d' ? null : p, from: p === 'custom' ? range?.from : null, to: p === 'custom' ? range?.to : null })} />
          {f.period === 'custom' && range && (
            <div className="dates">
              <input type="date" aria-label="From" value={range.from} min={meta.dataStart} max={meta.asOf} onChange={(e) => e.target.value && f.set({ from: e.target.value, to: range.to })} />
              <span>to</span>
              <input type="date" aria-label="To" value={range.to} min={meta.dataStart} max={meta.asOf} onChange={(e) => e.target.value && f.set({ from: range.from, to: e.target.value })} />
            </div>
          )}
          <span className="when" />
          {usingDummyData && <span className="tag" title="Figures are made up until the webhook API is connected">Dummy data</span>}
          <button className="icon" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Use light colours' : 'Use dark colours'}>{theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}</button>
          <button className="icon" onClick={signOut} aria-label="Sign out" title="Sign out"><LogOut size={20} /></button>
        </header>
        <main id="main" tabIndex={-1} className={busy ? 'busy' : ''} aria-busy={busy}>{children}</main>
      </div>
    </div>
  )
}
