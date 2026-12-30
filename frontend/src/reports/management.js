import { C, col, txt, kpi, chart, wide, bItems, catItems, expItems, trend, sortBy, sum, ratio, growth, names, vals, compareNote, profitSteps } from './kit.js'
import { inr, pct } from '../lib/format.js'
const L = (r) => r.map((x) => x.label)
const FY = 'Always shows the 12 months up to the end date.'
const idx = (rows, k) => rows.map((r) => r[k] / rows[0][k] * 100)
/** Last 12 months paired with the same month a year earlier; partial months are compared per day */
const pairs = (m) => { const a = m.lastMonths(24); return a.slice(-12).map((r) => { const y = a.find((q) => +q.key.slice(0, 4) === +r.key.slice(0, 4) - 1 && q.key.slice(5) === r.key.slice(5)); return { ...r, y } }) }
const perDay = (r, k) => r[k] / r.days

const growthReport = (id, title, k, word) => ({ id, title, fixed: FY, build(m) {
  const p = pairs(m).map((r) => ({ ...r, last: r.y?.[k], g: r.y ? growth(perDay(r, k), perDay(r.y, k)) : null })), full = p.filter((r) => r.y), b = sortBy(m.branches.map((x) => ({ name: x.name, cur: x[k], last: x.yoy?.[k], g: growth(x[k], x.yoy?.[k]) })), 'g'), has = b[0].g != null
  const cat = k === 'net' ? m.catTotals.map((c) => ({ name: c.name, value: c.revenue - c.prevRevenue })) : k === 'gp' ? null : null
  const drivers = k === 'np' && m.P ? [{ name: 'Previous', value: m.P.np, total: true }, { name: 'Gross profit', value: m.T.gp - m.P.gp }, { name: 'Stock losses', value: -(m.T.waste + m.T.shrink + m.T.compCost - m.P.waste - m.P.shrink - m.P.compCost) }, { name: 'Expenses', value: -(m.T.expenses - m.P.expenses) }, { name: 'Current', value: m.T.np, total: true }]
    : k === 'gp' && m.P ? [{ name: 'Previous', value: m.P.gp, total: true }, { name: 'More or fewer sales', value: (m.T.net - m.P.net) * m.P.gm }, { name: 'Margin change', value: (m.T.gm - m.P.gm) * m.T.net }, { name: 'Current', value: m.T.gp, total: true }]
    : m.P && [{ name: 'Previous', value: m.P.net, total: true }, ...cat, { name: 'Current', value: m.T.net, total: true }]
  const main = { net: C.area, gp: C.line, np: C.step }[k]
  return { note: compareNote(m), kpis: [kpi(word, m.T[k], 'inr', m.P?.[k], { note: 'Chosen period' }), kpi('Change on last year', growth(m.T[k], m.Y?.[k]), 'pct'), kpi('12-month total', sum(p, k))],
    charts: [chart(`${word}, this year and last`, main(L(full), [{ name: 'This year', data: vals(full, k) }, { name: 'Year before', data: vals(full, 'last'), color: 'mute' }]), 'Same months compared', wide), chart('Growth by month', C.diverging(full.map((r) => ({ name: r.label, value: r.g }))), 'Average day against last year'), drivers && chart('What changed since the previous period', C.waterfall(drivers), undefined, wide),
      has && (k === 'np' ? chart('Branch movement', C.slope('Last year', 'This year', b.map((x) => ({ name: x.name, a: x.last, b: x.cur })))) : k === 'gp' ? chart('Branch movement', C.dumbbell(b.map((x) => ({ name: x.name, a: x.last, b: x.cur })), 'Last year', 'This year')) : chart('Branch growth', C.lollipop(b.map((x) => ({ name: x.name, value: x.g })), 'pct'), 'On last year'))],
    columns: [txt('label', 'Month'), col(k, 'This year', 'inrFull', true), col('last', 'Year before', 'inrFull', true), col('g', 'Growth per day', 'pct')], rows: [...p].reverse() }
} })

const impact = (id, title, word, val, atCost, why, kind) => ({ id, title, build(m) {
  const v = val(m.T), t = trend(m), b = sortBy(m.branches.map((x) => ({ name: x.name, selected: x.selected, v: val(x), np: x.np, without: x.np + val(x), pts: val(x) / x.net, net: x.net })), 'pts'), lo = word.toLowerCase()
  const half = [0, 0.25, 0.5, 0.75, 1].map((c) => ({ name: `${c * 100}% cut`, value: m.T.np + v * c, hot: c === 0.5 }))
  const second = {
    waste: chart('By category', C.treemap(m.catTotals.map((c) => ({ name: c.name, color: c.id, value: c.wasteValue }))), 'At cost'),
    shrink: chart('Loss and profit', C.bubble(b.map((x) => ({ name: x.name, x: x.pts, y: x.np / x.net, size: x.v, hot: x.selected })), `${word} rate`, 'Net margin', 'pct', 'pct', 'inr', word), 'Bubble size is value lost'),
    disc: chart('Discount rate and bill size', C.bubble(m.branches.map((x) => ({ name: x.name, x: x.disc / x.gross, y: x.aov, size: x.net, hot: x.selected })), 'Discount rate', 'Average bill', 'pct', 'inrFull', 'inr', 'Net sales'), 'Do bigger discounts bring bigger bills?'),
    comp: chart('Why items were given', C.rose(['Service recovery', 'Tasting sample', 'VIP / corporate', 'Staff meal'].map((r) => ({ name: r, value: sum(m.reasons.filter((q) => q.reason === r && q.kind === 'complimentary'), 'amount') }))), 'At menu price'),
  }[kind]
  return { note: why, kpis: [kpi(word, v, 'inr', m.P && val(m.P), { invert: true, note: atCost }), kpi('Net profit', m.T.np, 'inr', m.P?.np), kpi('Margin points lost', v / m.T.net, 'pct', undefined, { invert: true }), kpi('Gain from halving it', v / 2)],
    charts: [chart('Profit with and without', C.waterfall([{ name: `Before ${lo}`, value: m.T.np + v, total: true }, { name: word, value: -v }, { name: 'Net profit', value: m.T.np, total: true }])), chart('Share of net sales over time', (kind === 'shrink' ? C.step : kind === 'comp' ? C.area : C.line)(L(t.rows), [{ name: word, data: t.rows.map((r) => val(r) / r.net) }], 'pct'), t.sub, wide), { ...second, wide: true }, chart('If it were reduced', C.columns(half), 'Net profit at each cut'), chart('Profit lost by branch', C.stacked(b.map((x) => x.name), [{ name: 'Net profit', data: b.map((x) => Math.max(0, x.np)) }, { name: word, data: vals(b, 'v'), color: 7 }], 'inr', { horizontal: true }), 'All branches', wide)],
    columns: [txt('name', 'Branch'), col('v', word, 'inrFull', true), col('pts', 'Of net sales', 'pct'), col('np', 'Net profit', 'inrFull', true), col('without', `Profit without ${lo}`, 'inrFull', true)], rows: b }
} })

export default [
  { id: 'company-growth', title: 'Overall company growth report', fixed: FY, build(m) {
    const mo = m.lastMonths(13).slice(0, -1), y = m.series('year', m.all.filter((r) => r.date <= m.to)), K = [['net', 'Net sales'], ['gp', 'Gross profit'], ['np', 'Net profit'], ['bills', 'Bills'], ['visitors', 'Visitors'], ['aov', 'Average bill']]
    const rows = K.map(([k, name]) => ({ name, k, cur: m.T[k], last: m.Y?.[k], g: growth(m.T[k], m.Y?.[k]), fmt: k }))
    return { kpis: rows.slice(0, 4).map((r) => kpi(`${r.name} growth`, r.g, 'pct', undefined, { note: 'Chosen period on last year' })),
      charts: [chart('Everything from the same start', C.line(L(mo), [{ name: 'Net sales', data: idx(mo, 'net') }, { name: 'Net profit', data: idx(mo, 'np') }, { name: 'Visitors', data: idx(mo, 'visitors') }], 'num', { scale: true }), 'First month set to 100. Full months only', wide), m.Y && chart('Growth on last year', C.diverging(sortBy(rows, 'g').map((r) => ({ name: r.name, value: r.g })))), chart('Average day by financial year', C.columns(y.map((r) => ({ name: r.label, value: r.net / r.days }))), 'Fair to incomplete years'), m.Y && chart('Shape of the business', C.radar(K.map(([, n]) => ({ name: n, max: 1.05 })), [{ name: 'This year', values: K.map(([k]) => m.T[k] / Math.max(m.T[k], m.Y[k])), raw: rows.map((r) => ratioTxt(r, 'cur')) }, { name: 'Last year', values: K.map(([k]) => m.Y[k] / Math.max(m.T[k], m.Y[k])), raw: rows.map((r) => ratioTxt(r, 'last')) }])), chart('Sales by month', C.stackedArea(L(mo), m.S.categories.map((c) => ({ name: c.name, color: c.id, data: mo.map((r) => r.cat[c.id]) }))), 'By category', wide)],
      columns: [txt('name', 'Measure'), col('cur', 'Chosen period', 'num'), col('last', 'Last year', 'num'), col('g', 'Growth', 'pct')], rows }
  } },
  { id: 'monthly-performance', title: 'Monthly business performance report', fixed: FY, build(m) {
    const mo = m.lastMonths(12), last = mo.at(-2) ?? mo[0], D = [['net', 'Net sales'], ['gm', 'Gross margin'], ['nm', 'Net margin'], ['conv', 'Conversion'], ['aov', 'Average bill'], ['achieved', 'Target achieved']]
    const z = D.flatMap(([k], y) => { const v = vals(mo, k).map((q, i) => (k === 'net' ? q / mo[i].days : q)), a = sum(v, (q) => q) / v.length; return v.map((q, x) => [x, y, q / a - 1]) })
    return { kpis: [kpi('Previous month', last.label, 'text'), kpi('Net sales', last.net, 'inr', mo.at(-3)?.net), kpi('Net profit', last.np, 'inr', mo.at(-3)?.np), kpi('Target achieved', last.achieved, 'pct')],
      charts: [chart('Scorecard', C.heatmap(L(mo), D.map((d) => d[1]), z, 'pct', { diverging: true }), 'Each month against its own 12-month average. Blue is better', wide), chart('Target achieved', C.gauge(last.achieved, last.label), 'Previous month'), chart('Sales and target', C.bullet(mo.map((r) => ({ name: r.label, value: r.net, target: r.target }))), undefined, { tall: true }), chart('Sales split into cost and profit', C.stacked(L(mo), [{ name: 'Cost of goods', data: vals(mo, 'cogs') }, { name: 'Expenses', data: vals(mo, 'expenses') }, { name: 'Stock losses', data: mo.map((r) => r.waste + r.shrink + r.compCost) }, { name: 'Net profit', data: mo.map((r) => Math.max(0, r.np)) }]), 'The full column is net sales', { wide: true, tall: true })],
      columns: [txt('label', 'Month'), col('net', 'Net sales', 'inrFull', true), col('gp', 'Gross profit', 'inrFull', true), col('gm', 'Gross margin', 'pct'), col('expenses', 'Expenses', 'inrFull', true), col('np', 'Net profit', 'inrFull', true), col('nm', 'Net margin', 'pct'), col('achieved', 'Target achieved', 'pct')], rows: [...mo].reverse() }
  } },
  { id: 'yoy', title: 'Year-on-year growth report', fixed: FY, build(m) {
    const p = pairs(m).filter((r) => r.y).map((r) => ({ ...r, last: r.y.net, g: growth(perDay(r, 'net'), perDay(r.y, 'net')), pg: growth(perDay(r, 'np'), perDay(r.y, 'np')), vg: growth(perDay(r, 'visitors'), perDay(r.y, 'visitors')) })), q = [0, 3, 6, 9].map((i) => { const g = p.slice(i, i + 3); return g.length && { name: `${g[0].label} – ${g.at(-1).label}`, a: sum(g, 'last') / sum(g, (r) => r.y.days), b: sum(g, 'net') / sum(g, 'days') } }).filter(Boolean)
    return { kpis: [kpi('Sales growth', growth(m.T.net, m.Y?.net), 'pct', undefined, { note: 'Chosen period' }), kpi('Profit growth', growth(m.T.np, m.Y?.np), 'pct'), kpi('Visitor growth', growth(m.T.visitors, m.Y?.visitors), 'pct')],
      charts: [chart('Net sales by month', C.grouped(L(p), [{ name: 'This year', data: vals(p, 'net') }, { name: 'Year before', data: vals(p, 'last'), color: 'mute' }]), undefined, wide), chart('Average day by quarter', C.dumbbell(q, 'Year before', 'This year')), chart('Growth rates', C.line(L(p), [{ name: 'Sales', data: vals(p, 'g') }, { name: 'Net profit', data: vals(p, 'pg') }, { name: 'Visitors', data: vals(p, 'vg') }], 'pct'), 'Average day against last year', wide), chart('Growth by month', C.radial(p.map((r) => ({ name: r.label, value: Math.max(0, r.g) })), 'pct'), 'Months with a fall show as zero')],
      columns: [txt('label', 'Month'), col('net', 'This year', 'inrFull', true), col('last', 'Year before', 'inrFull', true), col('g', 'Sales growth', 'pct'), col('pg', 'Profit growth', 'pct'), col('vg', 'Visitor growth', 'pct')], rows: [...p].reverse() }
  } },
  growthReport('revenue-growth', 'Revenue growth report', 'net', 'Net sales'),
  growthReport('gross-profit-growth', 'Gross profit growth report', 'gp', 'Gross profit'),
  growthReport('net-profit-growth', 'Net profit growth report', 'np', 'Net profit'),
  { id: 'branch-ranking', title: 'Branch ranking report', build(m) {
    const K = [['net', 'Sales', 1], ['nm', 'Margin', 1], ['g', 'Growth', 1], ['conv', 'Conversion', 1], ['wr', 'Low wastage', -1], ['achieved', 'Target', 1]]
    const b = m.branches.map((x) => ({ ...x, g: growth(x.net, x.yoy?.net) ?? 0, wr: x.waste / x.net })), rk = (k, d) => b.map((x) => 1 + b.filter((o) => d * o[k] > d * x[k]).length)
    const ranks = K.map(([k, , d]) => rk(k, d)), s = sortBy(b.map((x, i) => ({ ...x, r: ranks.map((r) => r[i]), score: sum(ranks, (r) => (b.length - r[i]) / (b.length - 1)) / K.length * 100 })), 'score').map((x, i) => ({ ...x, rank: i + 1, ...Object.fromEntries(K.map(([k], j) => ['r_' + k, x.r[j]])) }))
    return { note: 'Score is the average of six rankings, each with equal weight: 100 means first in everything.', kpis: s.slice(0, 3).map((x, i) => kpi(['First', 'Second', 'Third'][i], x.name, 'text', undefined, { note: `Score ${x.score.toFixed(0)}` })),
      charts: [chart('Overall score', C.bars(s.map((x) => ({ name: x.name, value: x.score, hot: x.selected })), 'num')), chart('Rank on each measure', C.heatmap(K.map((k) => k[1]), names(s), s.flatMap((x, y) => x.r.map((r, i) => [i, y, b.length + 1 - r])), 'num'), 'Points: 9 for first, 1 for last', wide), chart('Top three compared', C.radar(K.map((k) => ({ name: k[1], max: b.length })), s.slice(0, 3).map((x) => ({ name: x.name, values: x.r.map((r) => b.length + 1 - r), raw: x.r.map((r) => `rank ${r}`) })))), chart('Every measure', C.parallel([{ name: 'Sales', fmt: 'inr' }, { name: 'Margin', fmt: 'pct' }, { name: 'Growth', fmt: 'pct' }, { name: 'Conversion', fmt: 'pct' }, { name: 'Wastage', fmt: 'pct' }], s.map((x) => ({ name: x.name, hot: x.selected, values: [x.net, x.nm, x.g, x.conv, x.wr] }))), 'Each line is a branch', wide)],
      columns: [col('rank', 'Rank', 'num'), txt('name', 'Branch'), col('score', 'Score', 'num'), ...K.map(([k, n]) => col('r_' + k, `${n} rank`, 'num'))], rows: s }
  } },
  { id: 'product-profit', title: 'Product contribution to profit', build(m) {
    const p = sortBy(m.products, 'profit').map((x) => ({ ...x, share: x.profit / m.T.gp })); let r = 0; p.forEach((x) => { x.cum = r += x.share })
    const n80 = p.findIndex((x) => x.cum >= 0.8) + 1
    return { kpis: [kpi('Gross profit', m.T.gp, 'inr', m.P?.gp), kpi('Products making 80%', n80, 'num', undefined, { note: `of ${p.length} products` }), kpi('Largest contributor', p[0].name, 'text')],
      charts: [chart('Profit map', C.treemap(m.S.categories.map((c) => ({ name: c.name, color: c.id, children: p.filter((x) => x.cat === c.id && x.profit > 0).map((x) => ({ name: x.name, value: x.profit })) }))), 'Box size is gross profit', wide), chart('By category', C.donut(catItems(m, 'profit'))), chart('Running total', C.pareto(p.map((x) => ({ name: x.name, value: x.profit }))), 'All products', wide), chart('Sales and margin', C.bubble(p.map((x) => ({ name: x.name, x: x.revenue, y: x.margin, size: x.profit })), 'Net sales', 'Margin', 'inr', 'pct', 'inr', 'Gross profit', { labels: true }), 'Bubble size is gross profit')],
      columns: [txt('name', 'Product'), txt('category', 'Category'), col('revenue', 'Net sales', 'inrFull', true), col('profit', 'Gross profit', 'inrFull', true), col('share', 'Share', 'pct', true), col('cum', 'Running share', 'pct')], rows: p }
  } },
  { id: 'sales-expenses', title: 'Sales vs expenses analysis', build(m) {
    const t = trend(m), b = sortBy(m.branches.map((x) => ({ ...x, er: x.expenses / x.net })), 'er')
    return { note: compareNote(m), kpis: [kpi('Net sales', m.T.net, 'inr', m.P?.net), kpi('Expenses', m.T.expenses, 'inr', m.P?.expenses, { invert: true }), kpi('Expenses of sales', m.T.expenses / m.T.net, 'pct', m.P && m.P.expenses / m.P.net, { invert: true })],
      charts: [chart('Over time', C.area(L(t.rows), [{ name: 'Net sales', data: vals(t.rows, 'net') }, { name: 'Expenses', data: vals(t.rows, 'expenses') }]), t.sub, wide), chart('Expense mix', C.pie(expItems(m))), chart('Sales and expenses by branch', C.butterfly(names(b), { name: 'Expenses', data: vals(b, 'expenses') }, { name: 'Net sales', data: vals(b, 'net') })), chart('Do expenses follow sales?', C.bubble(b.map((x) => ({ name: x.name, x: x.net, y: x.expenses, size: x.er, hot: x.selected })), 'Net sales', 'Expenses', 'inr', 'inr', 'pct', 'Expense rate'), 'Bubble size is expense rate', wide)],
      columns: [txt('name', 'Branch'), col('net', 'Net sales', 'inrFull', true), col('expenses', 'Expenses', 'inrFull', true), col('er', 'Expense rate', 'pct'), col('np', 'Net profit', 'inrFull', true)], rows: b }
  } },
  { id: 'inventory-investment', title: 'Inventory investment report', build(m) {
    const f = 365 / m.len, c = sortBy(m.catTotals.map((x) => ({ ...x, turn: ratio(x.costTotal * f, x.stockValue), ret: ratio(x.profit * f, x.stockValue), share: x.stockValue / m.T.stockClose })), 'stockValue'), mo = m.lastMonths(12)
    return { kpis: [kpi('Money in stock', m.T.stockClose, 'inr', undefined, { note: 'At cost' }), kpi('Stock turns a year', m.T.cogs * f / m.T.stockClose, 'num1'), kpi('Days of cover', m.T.stockClose / (m.T.cogs / m.len), 'num1')],
      charts: [chart('Where money sits', C.sunburst(m.S.categories.map((x) => ({ name: x.name, color: x.id, children: sortBy(m.products.filter((p) => p.cat === x.id && p.stockValue > 0), 'stockValue').map((p) => ({ name: p.name, value: p.stockValue })) }))), 'Stock at cost', { tall: true }), chart('Share of stock and of profit', C.butterfly(names(c), { name: 'Share of stock', data: vals(c, 'share') }, { name: 'Share of gross profit', data: c.map((x) => x.profit / m.T.gp) }, 'pct'), 'Longer left ties up money for little return', { wide: true, tall: true }), chart('Stock turns', C.lollipop(sortBy(c, 'turn').map((x) => ({ name: x.name, value: x.turn })), 'num'), 'Times a year'), chart('Month-end stock', C.step(L(mo), [{ name: 'Stock at cost', data: vals(mo, 'stockClose') }], 'inr', { scale: true }), 'Axis does not start at zero', wide)],
      columns: [txt('name', 'Category'), col('stockValue', 'Stock at cost', 'inrFull', true), col('share', 'Share of stock', 'pct', true), col('turn', 'Turns a year', 'num1'), col('profit', 'Gross profit', 'inrFull', true)], rows: c }
  } },
  impact('wastage-impact', 'Wastage impact on profit', 'Wastage', (t) => t.waste, 'At cost', 'Wastage is baked but unsold or spoiled stock, valued at cost.', 'waste'),
  impact('shrinkage-impact', 'Shrinkage impact on profit', 'Shrinkage', (t) => t.shrink, 'At cost', 'Shrinkage is stock found missing at audits, valued at cost.', 'shrink'),
  impact('discount-impact', 'Discount impact on profit', 'Discounts', (t) => t.disc, 'Given at the till', '“Without discounts” assumes the same bills would have happened. Some sales depend on the offer, so treat it as an upper limit.', 'disc'),
  impact('complimentary-impact', 'Complimentary impact on profit', 'Complimentary', (t) => t.compCost, 'At cost', 'Only the cost of free items reduces profit; reasons are shown at menu price.', 'comp'),
  { id: 'revenue-branch', title: 'Revenue per branch report', build(m) {
    const b = sortBy(m.branches.map((x) => ({ ...x, day: x.net / x.days, rent: x.net / x.exp[1] })), 'net'), avg = sum(b, 'net') / b.length
    return { note: compareNote(m), kpis: [kpi('Average per branch', avg), kpi('Highest', b[0].name, 'text', undefined, { note: inr(b[0].net) }), kpi('Lowest', b.at(-1).name, 'text', undefined, { note: inr(b.at(-1).net) })],
      charts: [chart('Revenue', C.columns(bItems(m, 'net')), undefined, wide), chart('Against the average branch', C.diverging(b.map((x) => ({ name: x.name, value: x.net / avg - 1 })))), chart('Sales for each rupee of rent', C.lollipop(sortBy(b, 'rent').map((x) => ({ name: x.name, value: x.rent, hot: x.selected })), 'inrFull'), 'Higher is better'), chart('Daily sales spread', C.boxplot(m.branches.map((x) => ({ name: x.name, values: m.S.daily.filter((r) => r.b === x.id && r.date >= m.from && r.date <= m.to).map((r) => r.net) }))), 'Low, middle and high days', wide)],
      columns: [txt('name', 'Branch'), col('net', 'Net sales', 'inrFull', true), col('day', 'Per day'), col('rent', 'Sales per ₹1 of rent', 'num1'), col('aov', 'Average bill')], rows: b }
  } },
  { id: 'revenue-employee', title: 'Revenue per employee report', build(m) {
    const b = sortBy(m.branches.map((x) => ({ ...x, per: x.net / x.employees, pp: x.np / x.employees, sal: x.net / x.exp[0] })), 'per'), e = sum(b.filter((x) => m.ids.includes(x.id)), 'employees'), c = sortBy(m.cashiers, 'net').map((x) => ({ ...x, branch: m.nameOf[x.b] }))
    return { note: compareNote(m), kpis: [kpi('Employees', e, 'num'), kpi('Sales per employee', m.T.net / e), kpi('Profit per employee', m.T.np / e)],
      charts: [chart('Sales per employee', C.lollipop(b.map((x) => ({ name: x.name, value: x.per, hot: x.selected })))), chart('Sales and profit per employee', C.grouped(names(b), [{ name: 'Sales', data: vals(b, 'per') }, { name: 'Net profit', data: vals(b, 'pp') }]), undefined, wide), chart('Employees', C.pictorial(sortBy(b, 'employees').map((x) => ({ name: x.name, value: x.employees, hot: x.selected }))), 'Team size', wide), chart('Listed cashiers', C.histogram(vals(c, 'net'), 'inr', 'Cashiers', 8), 'Spread of sales handled')],
      columns: [txt('name', 'Branch'), col('employees', 'Employees', 'num', true), col('net', 'Net sales', 'inrFull', true), col('per', 'Sales per employee'), col('pp', 'Profit per employee'), col('sal', 'Sales per ₹1 of salary', 'num1')], rows: b }
  } },
  { id: 'kpi-summary', title: 'Business KPI summary', build(m) {
    const { T, P } = m, K = [['Net sales', 'net', 'inrFull'], ['Gross margin', 'gm', 'pct'], ['Net profit', 'np', 'inrFull'], ['Net margin', 'nm', 'pct'], ['Bills', 'bills', 'num'], ['Average bill', 'aov', 'inrFull'], ['Visitors', 'visitors', 'num'], ['Conversion', 'conv', 'pct'], ['Sales per visitor', 'spv', 'inrFull'], ['Wastage', 'waste', 'inrFull', 1], ['Shrinkage', 'shrink', 'inrFull', 1], ['Discounts', 'disc', 'inrFull', 1], ['Expenses', 'expenses', 'inrFull', 1]]
    const rows = K.map(([name, k, fmt, inv]) => { const g = P && growth(T[k], P[k]); return { name, curT: fmtv(T[k], fmt), prevT: P ? fmtv(P[k], fmt) : '–', g, status: g == null ? '–' : Math.abs(g) < 0.005 ? 'Steady' : (g > 0) !== !!inv ? 'Better' : 'Worse' } })
    return { kpis: K.slice(0, 8).map(([l, k, f, inv]) => kpi(l, T[k], f === 'inrFull' && T[k] > 1e5 ? 'inr' : f, P?.[k], { invert: inv })),
      charts: [chart('Target', C.gauge(T.achieved, 'of target achieved')), P && chart('Change in every KPI', C.diverging(rows.map((r) => ({ name: r.name, value: r.g }))), 'From the previous period', { tall: true }), chart('From sales to profit', C.waterfall(profitSteps(m)), undefined, { wide: true, tall: true }), chart('Key rates', C.rings([{ name: 'Net margin', value: Math.max(0, T.nm) }, { name: 'Gross margin', value: T.gm }, { name: 'Conversion', value: T.conv }]))],
      columns: [txt('name', 'KPI'), txt('curT', 'This period'), txt('prevT', 'Previous period'), col('g', 'Change', 'pct'), txt('status', 'Direction')], rows, keepOrder: true }
  } },
  { id: 'recommendations', title: 'Management action recommendations', build(m) {
    const recs = recommend(m), P = ['High', 'Medium', 'Low'], areas = [...new Set(vals(recs, 'area'))]
    return { note: 'These come from fixed rules run on the figures, not from an AI model yet. The AI version needs the backend and a model API key.', recs, kpis: [kpi('Actions', recs.length, 'num'), kpi('High priority', recs.filter((r) => r.priority === 'High').length, 'num'), kpi('Possible monthly gain', sum(recs.filter((r) => !r.once), 'impact'), 'inr', undefined, { note: 'Estimate if every action works; gains can overlap' })],
      charts: recs.length ? [chart('Possible gain by action', C.bars(recs.map((r) => ({ name: r.title, value: r.impact }))), 'Per month, except clearing old stock, which counts once', wide), chart('Priority', C.columns(P.map((p) => ({ name: p, value: recs.filter((r) => r.priority === p).length })), 'num'), 'Number of actions'), chart('Gain by area', C.rose(areas.map((a) => ({ name: a, value: sum(recs.filter((r) => r.area === a), 'impact') }))))] : [], empty: 'No rule found anything that needs action in this period.',
      columns: [txt('priority', 'Priority'), txt('area', 'Area'), txt('where', 'Where'), txt('title', 'Action'), txt('finding', 'What the figures show'), txt('how', 'Gain type'), col('impact', 'Possible gain')], rows: recs }
  } },
]
const ratioTxt = (r, k) => fmtv(r[k], r.k === 'bills' || r.k === 'visitors' ? 'num' : 'inrFull')
function fmtv(v, f) { return f === 'pct' ? pct(v) : f === 'num' ? Math.round(v).toLocaleString('en-IN') : inr(v) }

export function recommend(m) {
  const out = [], mth = 30 / m.len, sel = m.branches.filter((b) => m.ids.includes(b.id)), avg = (k) => sum(m.branches, k) / sum(m.branches, 'net')
  const add = (area, where, title, finding, impact, once = false) => out.push({ once, how: once ? 'One time' : 'Each month', area, where, title, finding, impact: Math.max(0, impact), priority: impact > 60000 ? 'High' : impact > 20000 ? 'Medium' : 'Low' })
  const wAvg = avg('waste'), sAvg = avg('shrink'), dAvg = avg('disc'), cAvg = sum(m.branches, 'bills') / sum(m.branches, 'visitors')
  for (const b of sel) {
    const w = b.waste / b.net, s = b.shrink / b.net, d = b.disc / b.net, yg = growth(b.net, b.yoy?.net)
    if (w > wAvg * 1.25) add('Wastage', b.name, `Cut the last bake at ${b.name}`, `Wastage is ${pct(w)} of sales against ${pct(wAvg)} for the company.`, (w - wAvg) * b.net * mth)
    if (s > sAvg * 1.3) add('Stock control', b.name, `Count stock twice a week at ${b.name}`, `Missing stock is ${pct(s)} of sales against ${pct(sAvg)} for the company.`, (s - sAvg) * b.net * mth)
    if (d > dAvg * 1.2) add('Discounts', b.name, `Set a discount limit at ${b.name}`, `Discounts are ${pct(d)} of sales against ${pct(dAvg)} for the company.`, (d - dAvg) * b.net * mth)
    if (b.conv < cAvg * 0.92) add('Customers', b.name, `Find out why visitors leave ${b.name}`, `Only ${pct(b.conv)} of visitors buy, against ${pct(cAvg)} for the company.`, (cAvg - b.conv) * 0.25 * b.visitors * b.aov * b.gm * mth)
    if (yg != null && yg < -0.02) add('Growth', b.name, `Plan a sales recovery at ${b.name}`, `Sales are ${pct(-yg)} below the same period last year.`, (b.yoy.net - b.net) * 0.5 * b.gm * mth)
  }
  const dead = sum(m.pick(m.branchProducts).filter((r) => r.idleDays >= 30), (r) => r.close * m.S.products[r.p].cost)
  if (dead > 2000) add('Stock control', m.branchName, 'Clear items with no sale in 30 days', `${inr(dead)} of stock at cost has not moved for 30 days or more.`, dead, true)
  const low = sortBy(m.products.filter((p) => p.available < 0.9), 'revenue').slice(0, 5)
  if (low.length) add('Availability', m.branchName, `Keep more ${low[0].name} on the shelf`, `Popular items are off the shelf too often: ${names(low).join(', ')}.`, sum(low, (p) => (p.revenue / p.available - p.revenue) * 0.5 * p.margin) * mth)
  return sortBy(out, 'impact')
}
