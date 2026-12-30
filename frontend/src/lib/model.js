// Turns a raw snapshot into the totals, groupings and series the reports read.
import { addDays, addMonths, toNum, toStr, dayOfWeek, daysInMonth, fmtDay, fmtMonth, fyStartYear, fyLabel } from './dates.js'

const FLOW = ['gross', 'disc', 'refund', 'comp', 'net', 'bills', 'visitors', 'cogs', 'waste', 'shrink', 'compCost', 'produced', 'gstOut', 'gstIn', 'draw', 'tally']
export const sum = (a, f) => a.reduce((s, x) => s + (typeof f === 'string' ? x[f] : f(x)), 0)
export const ratio = (a, b) => (b ? a / b : null)
export const growth = (cur, prev) => (prev ? (cur - prev) / Math.abs(prev) : null)
export const sortBy = (a, k, dir = -1) => [...a].sort((x, y) => dir * ((x[k] ?? -Infinity) - (y[k] ?? -Infinity)))
export const groupBy = (a, f) => { const m = new Map(); for (const x of a) { const k = f(x); m.has(k) ? m.get(k).push(x) : m.set(k, [x]) } return m }

export function createModel(S, branch) {
  const { from, to } = S, len = toNum(to) - toNum(from) + 1
  const isAll = branch === 'all'
  const ids = isAll ? S.branches.map((b) => b.id) : [branch]
  const nameOf = Object.fromEntries(S.branches.map((b) => [b.id, b.name]))
  const pick = (rows) => (isAll ? rows : rows.filter((r) => r.b === branch))
  const range = (rows, a, z) => rows.filter((r) => r.date >= a && r.date <= z)
  const all = pick(S.daily)
  const targetFor = (r) => (S.targets[`${r.b}|${r.date.slice(0, 7)}`] || 0) / daysInMonth(r.date)

  function totals(rows) {
    const t = Object.fromEntries(FLOW.map((k) => [k, 0]))
    t.cat = S.categories.map(() => 0); t.pay = S.paymentModes.map(() => 0); t.exp = S.expenseHeads.map(() => 0); t.target = 0
    let first = null, last = null
    for (const r of rows) {
      for (const k of FLOW) t[k] += r[k]
      r.cat.forEach((v, i) => { t.cat[i] += v }); r.pay.forEach((v, i) => { t.pay[i] += v }); r.exp.forEach((v, i) => { t.exp[i] += v })
      t.target += targetFor(r)
      if (!first || r.date < first) first = r.date
      if (!last || r.date > last) last = r.date
    }
    t.stockOpen = sum(rows.filter((r) => r.date === first), 'stockOpen')
    t.stockClose = sum(rows.filter((r) => r.date === last), 'stockClose')
    t.expenses = sum(t.exp, (v) => v)
    t.gp = t.net - t.cogs
    t.np = t.gp - t.waste - t.shrink - t.compCost - t.expenses
    t.gm = ratio(t.gp, t.net); t.nm = ratio(t.np, t.net)
    t.aov = ratio(t.net, t.bills); t.conv = ratio(t.bills, t.visitors); t.spv = ratio(t.net, t.visitors)
    t.achieved = ratio(t.net, t.target)
    t.days = new Set(rows.map((r) => r.date)).size
    return t
  }
  const complete = (a) => a >= S.dataStart
  const period = (a, z, rows = all) => (complete(a) ? totals(range(rows, a, z)) : null)
  const pf = addDays(from, -len), pt = addDays(from, -1)
  // 364 days keeps weekdays aligned with last year
  const yf = addDays(from, -364), yt = addDays(to, -364)

  const rows = range(all, from, to)
  const T = totals(rows), P = period(pf, pt), Y = period(yf, yt)

  const byBranch = groupBy(S.daily, (r) => r.b)
  const branches = S.branches.map((b) => {
    const own = byBranch.get(b.id) || []
    return { ...b, selected: !isAll && b.id === branch, ...totals(range(own, from, to)), prev: period(pf, pt, own), yoy: period(yf, yt, own) }
  })

  const KEY = {
    day: [(d) => d, fmtDay],
    week: [(d) => toStr(toNum(d) - dayOfWeek(toNum(d))), (k) => fmtDay(k)],
    month: [(d) => d.slice(0, 7), fmtMonth],
    year: [(d) => String(fyStartYear(d)), (k) => fyLabel(+k)],
  }
  function series(gran, src = rows) {
    const [key, label] = KEY[gran]
    return [...groupBy(src, (r) => key(r.date))].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, g]) => ({ key: k, label: label(k), ...totals(g) }))
  }
  const grain = len <= 45 ? 'day' : len <= 200 ? 'week' : 'month'
  const lastMonths = (n, src = all) => series('month', src.filter((r) => r.date <= to && r.date.slice(0, 7) > addMonths(to.slice(0, 7), -n)))
  const lastWeeks = (n, src = all) => series('week', range(src, toStr(toNum(to) - dayOfWeek(toNum(to)) - 7 * (n - 1)), to))

  const cats = S.categories
  const branchProducts = S.productSales.map((r) => ({ ...S.products[r.p], ...r }))
  const mergeProducts = (list) => S.products.map((p) => {
    const g = list.filter((r) => r.p === p.id), o = { ...p, category: cats[p.cat].name }
    for (const k of ['qty', 'revenue', 'waste', 'shrink', 'comp', 'prevQty', 'prevRevenue', 'open', 'close', 'produced']) o[k] = sum(g, k)
    o.costTotal = sum(g, 'cost'); o.idleDays = g.length ? Math.min(...g.map((r) => r.idleDays)) : 0
    // `cost` on the row is the period total; keep the unit cost separately
    o.unitCost = p.cost
    o.available = g.length ? sum(g, 'available') / g.length : null
    o.profit = o.revenue - o.costTotal; o.margin = ratio(o.profit, o.revenue)
    o.growth = complete(pf) ? growth(o.revenue, o.prevRevenue) : null
    o.stockValue = o.close * p.cost; o.cover = o.qty ? o.close / (o.qty / len) : null
    o.sellThrough = ratio(o.qty, o.open + o.produced)
    return o
  })
  const products = mergeProducts(pick(branchProducts))
  const catTotals = cats.map((c) => {
    const g = products.filter((p) => p.cat === c.id), o = { ...c }
    for (const k of ['qty', 'revenue', 'costTotal', 'profit', 'prevRevenue', 'stockValue']) o[k] = sum(g, k)
    o.wasteValue = sum(g, (p) => p.waste * p.unitCost); o.margin = ratio(o.profit, o.revenue); o.share = ratio(o.revenue, T.net)
    o.growth = complete(pf) ? growth(o.revenue, o.prevRevenue) : null
    return o
  })

  const hourRows = pick(S.hourly)
  const hourKeys = [...new Set(S.hourly.map((r) => r.h))].sort((a, b) => a - b)
  const hours = hourKeys.map((h) => {
    const g = hourRows.filter((r) => r.h === h), o = { h, label: hourLabel(h), net: sum(g, 'net'), bills: sum(g, 'bills'), visitors: sum(g, 'visitors') }
    return { ...o, conv: ratio(o.bills, o.visitors), aov: ratio(o.net, o.bills), spv: ratio(o.net, o.visitors), share: ratio(o.net, T.net) }
  })
  const hourGrid = (field) => { // [hourIndex, weekday, value]
    const m = new Map(); for (const r of hourRows) { const k = `${hourKeys.indexOf(r.h)}|${r.w}`; m.set(k, (m.get(k) || 0) + r[field]) }
    return [...m].map(([k, v]) => [...k.split('|').map(Number), v])
  }

  const bookBranches = S.branches.filter((b) => ids.includes(b.id))
  const parties = pick(S.parties)
  const cashMove = (g) => sum(g, (r) => r.net - r.produced - r.draw - sum(r.exp, (v) => v))
  const books = (() => {
    const b = { fixedAssets: sum(bookBranches, 'fixedAssets'), loans: sum(bookBranches, 'loans'), debtors: sum(parties.filter((p) => p.kind === 'debtor'), 'total'), creditors: sum(parties.filter((p) => p.kind === 'creditor'), 'total') }
    b.cashOpen = sum(bookBranches, 'openingCash') + cashMove(all.filter((r) => r.date < from))
    b.cashClose = b.cashOpen + cashMove(rows)
    b.capitalOpen = b.fixedAssets + b.debtors + b.cashOpen + T.stockOpen - b.creditors - b.loans
    return b
  })()

  return {
    S, from, to, len, branch, isAll, branchName: isAll ? 'All branches' : nameOf[branch], nameOf, ids, rows, all, T, P, Y, totals, series, grain, trend: series(grain),
    lastMonths, lastWeeks, branches, products, branchProducts, mergeProducts, catTotals, hours, hourGrid, hourKeys, pick, books,
    cashiers: pick(S.cashiers), audits: pick(S.audits), reasons: pick(S.reasons), vouchers: pick(S.vouchers), parties,
    grainWord: { day: 'day', week: 'week', month: 'month' }[grain],
  }
}
export const hourLabel = (h) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`
