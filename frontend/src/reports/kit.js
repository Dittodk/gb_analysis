import { sum, ratio, sortBy } from '../lib/model.js'
import { addDays, toNum, dayOfWeek, DOW, fmtDate } from '../lib/dates.js'
export { sum, ratio, sortBy, groupBy, growth } from '../lib/model.js'
export { DOW, fmtDay, fmtDate, fmtMonth } from '../lib/dates.js'
export * as C from '../lib/charts.js'

/** Table column. total: show the sum in the footer */
export const col = (key, label, fmt = 'inrFull', total = false) => ({ key, label, fmt, total })
export const txt = (key, label) => ({ key, label, fmt: 'text' })
/** Headline figure. prev enables the change badge; invert = lower is better */
export const kpi = (label, value, fmt = 'inr', prev, o = {}) => ({ label, value: value ?? null, fmt, prev, ...o })
export const chart = (title, option, sub, o = {}) => ({ title, option, sub, ...o })
export const wide = { wide: true }

export const bItems = (m, key) => sortBy(m.branches, key).map((b) => ({ name: b.name, value: b[key], hot: b.selected }))
export const pItems = (list, key) => list.map((p) => ({ name: p.name, value: p[key] }))
export const catItems = (m, key = 'revenue') => m.catTotals.map((c) => ({ name: c.name, value: c[key], color: c.id }))
export const catTree = (m, key = 'revenue', n = 8) => m.catTotals.map((c) => ({ name: c.name, color: c.id, children: sortBy(m.products.filter((p) => p.cat === c.id && p[key] > 0), key).slice(0, n).map((p) => ({ name: p.name, value: p[key] })) }))
export const payItems = (m) => m.S.paymentModes.map((name, i) => ({ name, value: m.T.pay[i], color: i }))
export const expItems = (m) => m.S.expenseHeads.map((name, i) => ({ name, value: m.T.exp[i], color: i })).sort((a, b) => b.value - a.value)
export const branchCat = (m) => m.branches.flatMap((b, y) => b.cat.map((v, x) => [x, y, v]))
export const names = (list) => list.map((x) => x.name)
export const vals = (list, k) => list.map((x) => x[k])
export const reasonItems = (m, kind) => m.S.reasons.filter((r) => r.kind === kind).reduce((a, r) => { if (!m.ids.includes(r.b)) return a; const f = a.find((x) => x.name === r.reason); f ? (f.value += r.amount) : a.push({ name: r.reason, value: r.amount }); return a }, [])

/** Short periods still need enough points for a trend, so widen to 14 days */
export function trend(m) {
  if (m.len >= 14) return { rows: m.trend, sub: `By ${m.grainWord}` }
  const a = addDays(m.to, -13)
  return { rows: m.series('day', m.all.filter((r) => r.date >= a && r.date <= m.to)), sub: `14 days to ${fmtDate(m.to)}` }
}
export function days(m, n = 14) {
  const a = addDays(m.to, -(Math.max(n, m.len) - 1))
  return m.series('day', m.all.filter((r) => r.date >= a && r.date <= m.to))
}
export function weekdays(m) {
  const d = days(m, 28)
  return DOW.map((name, w) => { const g = d.filter((r) => dayOfWeek(toNum(r.key)) === w), n = g.length || 1; return { name, net: sum(g, 'net') / n, bills: sum(g, 'bills') / n, visitors: sum(g, 'visitors') / n, list: g } })
}
export const compareNote = (m) => (m.isAll ? null : `Compares all branches, with ${m.branchName} highlighted.`)
export const profitSteps = (m, T = m.T) => [
  { name: 'Net sales', value: T.net, total: true }, { name: 'Cost of goods', value: -T.cogs }, { name: 'Wastage', value: -T.waste }, { name: 'Shrinkage', value: -T.shrink },
  { name: 'Free items', value: -T.compCost }, { name: 'Salaries', value: -T.exp[0] }, { name: 'Rent', value: -T.exp[1] }, { name: 'Other expenses', value: -(T.expenses - T.exp[0] - T.exp[1]) }, { name: 'Net profit', value: T.np, total: true },
]
export { ratio as div }
