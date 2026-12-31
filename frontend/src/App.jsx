import { useCallback, useEffect, useMemo, useState } from 'react'
import { Routes, Route, useLocation, useParams } from 'react-router-dom'
import { getMeta, getSnapshot, isSignedIn } from './data/api.js'
import { resolvePeriod } from './lib/dates.js'
import { createModel } from './lib/model.js'
import { useFilters } from './lib/useFilters.js'
import { GROUPS, MODULES } from './reports/index.js'
import { ThemeContext } from './components/Chart.jsx'
import Layout from './components/Layout.jsx'
import ReportView from './components/ReportView.jsx'
import BranchCards from './components/BranchCards.jsx'
import ReportsIndex from './components/ReportsIndex.jsx'
import Targets from './components/Targets.jsx'
import Login from './components/Login.jsx'
import Counter from './components/Counter.jsx'
import SummaryChat from './components/SummaryChat.jsx'
import { inr, pct } from './lib/format.js'
import { growth } from './lib/model.js'

export default function App() {
  const [signedIn, setSignedIn] = useState(isSignedIn)
  useEffect(() => {
    document.documentElement.dataset.theme = localStorage.getItem('gb.theme') || 'light'
    const out = () => setSignedIn(false)
    addEventListener('gb:signed-out', out); return () => removeEventListener('gb:signed-out', out)
  }, [])
  return signedIn ? <Main /> : <Login onDone={() => setSignedIn(true)} />
}

function Main() {
  const f = useFilters(), loc = useLocation()
  const [theme, setTheme] = useState(() => localStorage.getItem('gb.theme') || 'light')
  const [meta, setMeta] = useState(null), [snap, setSnap] = useState(null)
  const [error, setError] = useState(null), [busy, setBusy] = useState(true), [version, setVersion] = useState(0)

  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('gb.theme', theme) }, [theme])
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  useEffect(() => { getMeta().then(setMeta).catch((e) => { setError(e); setBusy(false) }) }, [version])

  const range = meta && resolvePeriod(f.period, meta.asOf, f.from, f.to, meta.dataStart)
  const from = range?.from, to = range?.to
  useEffect(() => {
    if (!from) return
    let live = true
    setBusy(true); setError(null)
    // The short wait lets the page show that it is working before the numbers are crunched
    const t = setTimeout(() => getSnapshot({ from, to }).then((s) => live && setSnap(s)).catch((e) => live && setError(e)).finally(() => live && setBusy(false)), 20)
    return () => { live = false; clearTimeout(t) }
  }, [from, to, version])

  const reload = useCallback(() => { setError(null); setBusy(true); setVersion((v) => v + 1) }, [])
  const branch = snap?.branches.some((b) => b.id === f.branch) ? f.branch : 'all'
  const model = useMemo(() => snap && createModel(snap, branch), [snap, branch])

  return (
    <ThemeContext.Provider value={theme}>
      <Layout f={f} branch={branch} branches={snap?.branches} meta={meta} range={range} theme={theme} setTheme={setTheme} busy={busy}>
        {error ? (
          <div className="empty" role="alert"><h1>The figures could not be loaded</h1><p>{error.message}</p><button className="btn primary" onClick={reload}>Try again</button></div>
        ) : !model ? <p className="empty" role="status">Loading figures…</p> : (
          <Routes>
            <Route path="/" element={<Dashboard m={model} f={f} />} />
            <Route path="/sales/hourly" element={<ReportView key="hourly" m={model} report={MODULES.hourly} />} />
            <Route path="/sales/discounts" element={<ReportView key="disc" m={model} report={MODULES.discounts} />} />
            <Route path="/product/performance" element={<ReportView key="prod" m={model} report={MODULES.productPerformance} />} />
            <Route path="/stock/audit" element={<ReportView key="audit" m={model} report={MODULES.stockAudit} />} />
            <Route path="/customer/footfall" element={<ReportView key="foot" m={model} report={MODULES.footfall} />} />
            <Route path="/reports" element={<ReportsIndex f={f} />} />
            <Route path="/reports/:group/:id" element={<ReportRoute m={model} />} />
            <Route path="/targets" element={<Targets m={model} onSaved={reload} />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        )}
      </Layout>
      {snap && <SummaryChat snap={snap} />}
    </ThemeContext.Provider>
  )
}

const NotFound = () => <div className="empty"><h1>Page not found</h1><p>Choose a page from the menu.</p></div>

function ReportRoute({ m }) {
  const { group, id } = useParams()
  const g = GROUPS.find((x) => x.id === group), r = g?.reports.find((x) => x.id === id)
  return r ? <ReportView key={`${group}/${id}`} m={m} report={r} group={g} /> : <NotFound />
}

function Dashboard({ m, f }) {
  const [view, setView] = useState('common')
  const tabs = (
    <div className="segmented" role="group" aria-label="Dashboard view">
      <button aria-pressed={view === 'common'} onClick={() => setView('common')}>Common</button>
      <button aria-pressed={view === 'branch'} onClick={() => setView('branch')}>Branch based</button>
    </div>
  )
  const g = growth(m.T.net, m.P?.net), when = m.len === 1 ? 'in one day' : `in ${m.len} days`
  const sub = !Number.isFinite(g) ? undefined : Math.abs(g) < 0.0005 ? 'Level with the period before.' : `${g > 0 ? 'Up' : 'Down'} ${pct(Math.abs(g))} on the ${m.len === 1 ? 'day' : `${m.len} days`} before.`
  return view === 'common' ? <ReportView m={m} report={MODULES.dashboard} actions={tabs} title={`${inr(m.T.net)} sold ${when}`} sub={sub} sign={<Counter m={m} onPick={f.setBranch} />} /> : <BranchCards m={m} actions={tabs} onPick={(id) => { f.setBranch(id); setView('common'); scrollTo(0, 0) }} />
}
