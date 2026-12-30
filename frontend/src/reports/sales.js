import { C, col, txt, kpi, chart, wide, bItems, catItems, catTree, payItems, trend, days, weekdays, sortBy, sum, ratio, growth, names, vals, compareNote, branchCat, DOW, fmtMonth } from './kit.js'

const salesCols = (first) => [txt('label', first), col('gross', 'Gross sales', 'inrFull', true), col('disc', 'Discounts', 'inrFull', true), col('refund', 'Refunds', 'inrFull', true), col('net', 'Net sales', 'inrFull', true), col('bills', 'Bills', 'num', true), col('aov', 'Average bill')]
const withGrowth = (rows) => rows.map((r, i) => ({ ...r, change: i ? growth(r.net, rows[i - 1].net) : null }))
const base = (m) => [kpi('Net sales', m.T.net, 'inr', m.P?.net), kpi('Bills', m.T.bills, 'num', m.P?.bills), kpi('Average bill', m.T.aov, 'inrFull', m.P?.aov)]
const L = (rows) => rows.map((r) => r.label)

export default [
  { id: 'daily', title: 'Daily sales report', build(m) {
    const d = days(m, 28), wd = weekdays(m)
    return { kpis: [...base(m), kpi('Average day', m.T.net / m.T.days, 'inr', m.P && m.P.net / m.P.days)],
      charts: [chart('Net sales each day', C.area(L(d), [{ name: 'Net sales', data: vals(d, 'net') }]), 'At least 28 days shown', wide), chart('Spread of days', C.histogram(vals(d, 'net')), 'How often each sales level happens'), chart('Calendar', C.calendar(days(m, 90).map((r) => [r.key, r.net])), 'At least 90 days shown', wide), chart('Weekday spread', C.boxplot(wd.map((x) => ({ name: x.name, values: vals(x.list, 'net') }))), 'Low, middle and high')],
      columns: salesCols('Date'), rows: m.series('day').reverse() }
  } },
  { id: 'weekly', title: 'Weekly sales report', fixed: 'Always shows the 12 weeks up to the end date.', build(m) {
    const w = withGrowth(m.lastWeeks(12)), d = m.all.filter((r) => r.date >= w[0].key && r.date <= m.to), ds = m.series('day', d)
    const candles = w.map((x) => { const g = ds.filter((r) => r.key >= x.key).slice(0, 7), v = vals(g, 'net'); return { label: x.label, open: v[0], close: v[v.length - 1], low: Math.min(...v), high: Math.max(...v) } })
    return { kpis: [kpi('This week so far', w.at(-1).net), kpi('Previous week', w.at(-2)?.net, 'inr', w.at(-3)?.net), kpi('Best week', Math.max(...vals(w, 'net')))],
      charts: [chart('Net sales each week', C.columns(w.map((x, i) => ({ name: x.label, value: x.net, hot: i === w.length - 1 }))), 'Current, unfinished week highlighted', wide), chart('Weekly change', C.diverging(w.slice(1, -1).map((x) => ({ name: x.label, value: x.change }))), 'Full weeks only'), chart('Range inside each week', C.candle(candles), 'Lowest, first, last and highest day. Blue closed higher', wide), chart('Bills each week', C.step(L(w), [{ name: 'Bills', data: vals(w, 'bills') }], 'num'))],
      columns: [...salesCols('Week starting'), col('change', 'Change', 'pct')], rows: [...w].reverse() }
  } },
  { id: 'monthly', title: 'Monthly sales report', fixed: 'Always shows the 12 months up to the end date.', build(m) {
    const w = withGrowth(m.lastMonths(12)), avg = sum(w, 'net') / w.length
    return { kpis: [kpi('This month so far', w.at(-1).net), kpi('Previous month', w.at(-2)?.net, 'inr', w.at(-3)?.net), kpi('Monthly average', avg), kpi('12-month sales', sum(w, 'net'))],
      charts: [chart('Net sales each month', C.columns(w.map((x) => ({ name: x.label, value: x.net }))), undefined, wide), chart('Season shape', C.radial(w.map((x) => ({ name: x.label, value: x.net }))), 'Longer bars are bigger months'), chart('Category sales by month', C.stackedArea(L(w), m.S.categories.map((c) => ({ name: c.name, color: c.id, data: w.map((x) => x.cat[c.id]) }))), undefined, wide), chart('Average bill', C.line(L(w), [{ name: 'Average bill', data: vals(w, 'aov') }], 'inrFull', { scale: true, smooth: true }), 'Axis does not start at zero')],
      columns: [...salesCols('Month'), col('change', 'Change', 'pct')], rows: [...w].reverse() }
  } },
  { id: 'yearly', title: 'Yearly sales report', fixed: 'Shows every financial year (April to March) with data. The first and current years are incomplete.', build(m) {
    const y = m.series('year', m.all.filter((r) => r.date <= m.to)), mo = m.series('month', m.all.filter((r) => r.date <= m.to)), MN = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar']
    const idx = (k) => (+k.slice(5, 7) + 8) % 12, fy = (k) => (+k.slice(5, 7) >= 4 ? k.slice(0, 4) : String(+k.slice(0, 4) - 1)), last = y.slice(-3)
    const grid = last.map((r) => ({ name: r.label, data: MN.map((_, i) => mo.find((x) => fy(x.key) === r.key && idx(x.key) === i)?.net ?? null) }))
    return { kpis: [kpi('This financial year so far', y.at(-1).net), kpi('Last financial year', y.at(-2)?.net ?? null), kpi('Average day this year', y.at(-1).net / y.at(-1).days, 'inr', y.at(-2) && y.at(-2)?.net / y.at(-2).days)],
      charts: [chart('Month by month, year on year', C.line(MN, grid), 'Lines overlap where years repeat', wide), chart('Average day in each year', C.lollipop(y.map((r) => ({ name: r.label, value: r.net / r.days }))), 'Fair to incomplete years'), chart('Year and month', C.heatmap(MN, names(grid), grid.flatMap((g, yi) => g.data.map((v, x) => [x, yi, v]).filter((c) => c[2] != null))), 'Blank months have no data', wide), chart('Category mix by year', C.share100(L(y), m.S.categories.map((c) => ({ name: c.name, color: c.id, data: y.map((r) => r.cat[c.id]) }))), 'Share of net sales')],
      columns: [txt('label', 'Year'), col('days', 'Days with data', 'num'), ...salesCols('').slice(1), col('avg', 'Average day')], rows: y.map((r) => ({ ...r, avg: r.net / r.days })).reverse() }
  } },
  { id: 'hourly', title: 'Hourly sales report', build(m) {
    const H = m.hours, pk = sortBy(H, 'net')[0]
    return { kpis: [kpi('Busiest hour', pk.label, 'text'), kpi('Sales in that hour', pk.net), kpi('Share of sales', pk.share, 'pct')],
      charts: [chart('Net sales by hour', C.area(L(H), [{ name: 'Net sales', data: vals(H, 'net') }]), undefined, wide), chart('Clock view', C.radial(H.map((h) => ({ name: h.label, value: h.net, hot: h === pk })))), chart('Hour and weekday', C.heatmap(L(H), DOW, m.hourGrid('net')), undefined, wide), chart('Bills by hour', C.lollipop(H.map((h) => ({ name: h.label, value: h.bills })), 'num'))],
      columns: [txt('label', 'Hour'), col('net', 'Net sales', 'inrFull', true), col('share', 'Share', 'pct', true), col('bills', 'Bills', 'num', true), col('aov', 'Average bill')], rows: H }
  } },
  { id: 'branch', title: 'Branch-wise sales report', build(m) {
    const b = sortBy(m.branches, 'net').map((x) => ({ ...x, change: growth(x.net, x.prev?.net), share: x.net / sum(m.branches, 'net') })), mo = [...new Set(m.S.daily.map((r) => r.date.slice(0, 7)))].filter((k) => k <= m.to.slice(0, 7)).slice(-12)
    return { note: compareNote(m), kpis: base(m), charts: [chart('Net sales by branch', C.bars(bItems(m, 'net'))), chart('Twelve-month trend', C.smallMultiples(mo.map(fmtMonth), m.branches.map((x) => ({ name: x.name, data: mo.map((k) => sum(m.S.daily.filter((r) => r.b === x.id && r.date.slice(0, 7) === k), 'net')) }))), 'Same scale in every panel', { wide: true, tall: true }), chart('Branch and category', C.chord(m.branches.flatMap((x) => m.S.categories.map((c) => [x.name, c.name, x.cat[c.id]])), 'inr', Object.fromEntries(m.S.categories.map((c) => [c.name, c.id]))), 'Ribbon width is net sales', { tall: true }), chart('Category mix by branch', C.share100(names(b), m.S.categories.map((c) => ({ name: c.name, color: c.id, data: b.map((x) => x.cat[c.id]) }))), 'Share of net sales', wide)],
      columns: [txt('name', 'Branch'), ...salesCols('').slice(1), col('share', 'Share', 'pct', true), col('change', 'Change', 'pct')], rows: b }
  } },
  { id: 'cashier', title: 'Cashier-wise sales report', build(m) {
    const c = sortBy(m.cashiers, 'net').map((x) => ({ ...x, branch: m.nameOf[x.b], aov: ratio(x.net, x.bills), rate: ratio(x.disc, x.net) })), shifts = [...new Set(vals(c, 'shift'))]
    return { kpis: [kpi('Cashiers', c.length, 'num'), kpi('Top cashier', c[0].name, 'text', undefined, { note: c[0].branch }), kpi('Average per cashier', sum(c, 'net') / c.length)],
      charts: [chart('Sales by cashier', C.bars(c.slice(0, 12).map((x) => ({ name: x.name, value: x.net }))), 'Top 12', { tall: true }), chart('Bills and average bill', C.bubble(c.map((x) => ({ name: x.name, x: x.bills, y: x.aov, size: x.net })), 'Bills', 'Average bill', 'num', 'inrFull', 'inr', 'Net sales', { labels: true }), 'Bubble size is net sales', { wide: true, tall: true }), chart('Sales by shift', C.donut(shifts.map((s) => ({ name: s, value: sum(c.filter((x) => x.shift === s), 'net') })))), chart('Discount rate', C.lollipop(sortBy(c, 'rate').slice(0, 10).map((x) => ({ name: x.name, value: x.rate })), 'pct'), 'Ten highest'), chart('Refunds', C.columns(sortBy(c, 'refund').slice(0, 10).map((x) => ({ name: x.name, value: x.refund }))), 'Ten highest')],
      columns: [txt('id', 'ID'), txt('name', 'Cashier'), txt('branch', 'Branch'), txt('shift', 'Shift'), col('net', 'Net sales', 'inrFull', true), col('bills', 'Bills', 'num', true), col('aov', 'Average bill'), col('disc', 'Discounts', 'inrFull', true), col('rate', 'Discount rate', 'pct'), col('refund', 'Refunds', 'inrFull', true)], rows: c }
  } },
  { id: 'payment', title: 'Payment mode report', build(m) {
    const p = payItems(m), tot = sum(p, 'value'), t = trend(m), pm = m.S.paymentModes
    return { kpis: p.map((x) => kpi(x.name, x.value, 'inr', m.P?.pay[x.color], { note: `${(x.value / tot * 100).toFixed(1)}% of collections` })),
      charts: [chart('Share of collections', C.donut(p), 'Including GST'), chart('Collections over time', C.stacked(L(t.rows), pm.map((name, i) => ({ name, color: i, data: t.rows.map((r) => r.pay[i]) }))), t.sub, wide), chart('Branch to payment mode', C.sankey(m.branches.filter((b) => m.ids.includes(b.id)).flatMap((b) => pm.map((n, i) => [b.name, n, b.pay[i]])), 'inr', Object.fromEntries(pm.map((n, i) => [n, i]))), undefined, wide), chart('Every 100 rupees collected', C.waffle(p), 'One square is ₹1')],
      columns: [txt('name', 'Payment mode'), col('value', 'Collected', 'inrFull', true), col('share', 'Share', 'pct', true), col('prev', 'Previous period', 'inrFull', true), col('change', 'Change', 'pct')], rows: p.map((x) => ({ ...x, share: x.value / tot, prev: m.P?.pay[x.color], change: growth(x.value, m.P?.pay[x.color]) })) }
  } },
  { id: 'category', title: 'Category-wise sales report', build(m) {
    const c = sortBy(m.catTotals, 'revenue'), t = trend(m)
    return { kpis: [kpi('Largest category', c[0].name, 'text', undefined, { note: `${(c[0].share * 100).toFixed(1)}% of net sales` }), kpi('Net sales', m.T.net, 'inr', m.P?.net), kpi('Best margin', sortBy(c, 'margin')[0].name, 'text')],
      charts: [chart('Category share', C.rose(catItems(m)), 'Net sales'), chart('Products inside each category', C.treemap(catTree(m)), undefined, wide), chart('Category flow over time', C.river(t.rows.map((r) => (r.key.length === 7 ? r.key + '-01' : r.key)), m.S.categories.map((x) => ({ name: x.name, color: x.id, data: t.rows.map((r) => r.cat[x.id]) }))), t.sub, wide), chart('Change by category', C.diverging(c.filter((x) => x.growth != null).map((x) => ({ name: x.name, value: x.growth }))), 'From the previous period'), chart('Category by branch', C.heatmap(names(m.S.categories), names(m.branches), branchCat(m)), 'All branches', wide)],
      columns: [txt('name', 'Category'), col('qty', 'Units', 'num', true), col('revenue', 'Net sales', 'inrFull', true), col('share', 'Share', 'pct', true), col('profit', 'Gross profit', 'inrFull', true), col('margin', 'Margin', 'pct'), col('growth', 'Change', 'pct')], rows: c }
  } },
  { id: 'product', title: 'Product-wise sales report', build(m) {
    const p = sortBy(m.products, 'revenue').map((x) => ({ ...x, share: x.revenue / m.T.net, avg: ratio(x.revenue, x.qty) }))
    return { kpis: [kpi('Products sold', p.filter((x) => x.qty > 0).length, 'num'), kpi('Units', sum(p, 'qty'), 'num', m.P && sum(p, 'prevQty')), kpi('Average price per unit', m.T.net / sum(p, 'qty'), 'inrFull')],
      charts: [chart('Top 15 products', C.bars(p.slice(0, 15).map((x) => ({ name: x.name, value: x.revenue, color: undefined }))), 'Net sales', { tall: true }), chart('Categories and products', C.sunburst(catTree(m, 'revenue', 6)), undefined, { tall: true }), chart('Price and volume', C.scatter(p.map((x) => ({ name: x.name, x: x.price, y: x.qty })), 'Menu price', 'Units sold', 'inrFull', 'num'), 'Each dot is a product'), chart('This period and last', C.dumbbell(p.slice(0, 12).map((x) => ({ name: x.name, a: x.prevRevenue, b: x.revenue })), 'Previous', 'Current'), 'Top 12', wide)],
      columns: [txt('sku', 'SKU'), txt('name', 'Product'), txt('category', 'Category'), col('price', 'Menu price', 'inrFull'), col('qty', 'Units', 'num', true), col('avg', 'Net per unit', 'inrFull'), col('revenue', 'Net sales', 'inrFull', true), col('share', 'Share', 'pct', true)], rows: p }
  } },
  { id: 'growth', title: 'Sales growth report', build(m) {
    const w = withGrowth(m.lastMonths(13)).slice(1, -1), b = sortBy(m.branches.map((x) => ({ ...x, pg: growth(x.net, x.prev?.net), yg: growth(x.net, x.yoy?.net) })), 'yg'), hasY = b.some((x) => x.yg != null)
    return { note: compareNote(m), kpis: [kpi('Against previous period', growth(m.T.net, m.P?.net), 'pct'), kpi('Against last year', growth(m.T.net, m.Y?.net), 'pct', undefined, { note: 'Same weekdays, 52 weeks earlier' }), kpi('Net sales', m.T.net, 'inr', m.P?.net)],
      charts: [chart('Month-on-month change', C.columns(w.map((x) => ({ name: x.label, value: x.change, color: x.change >= 0 ? 0 : 7 })), 'pct'), 'Full months', wide), hasY && chart('Branch change on last year', C.diverging(b.map((x) => ({ name: x.name, value: x.yg })))), hasY && chart('Last year to this year', C.slope('Last year', 'This year', b.map((x) => ({ name: x.name, a: x.yoy.net, b: x.net }))), 'Blue rose, red fell', wide), chart('What moved sales', C.waterfall([{ name: 'Previous period', value: m.P?.net ?? 0, total: true }, ...m.catTotals.map((c) => ({ name: c.name, value: c.revenue - c.prevRevenue })), { name: 'This period', value: m.T.net, total: true }]), 'Change by category', wide)],
      columns: [txt('name', 'Branch'), col('net', 'This period', 'inrFull', true), col('p', 'Previous period', 'inrFull', true), col('pg', 'Change', 'pct'), col('y', 'Last year', 'inrFull', true), col('yg', 'Change on year', 'pct')], rows: b.map((x) => ({ ...x, p: x.prev?.net, y: x.yoy?.net })) }
  } },
  { id: 'target', title: 'Sales target vs actual report', build(m) {
    const w = m.lastMonths(12), b = sortBy(m.branches, 'achieved'), t = m.series('day'); let a = 0, g = 0
    const cum = t.map((r) => ({ label: r.label, a: (a += r.net), g: (g += r.target) }))
    return { note: compareNote(m), action: { to: '/targets', label: 'Edit targets' }, kpis: [kpi('Target', m.T.target), kpi('Actual', m.T.net), kpi('Achieved', m.T.achieved, 'pct'), kpi(m.T.net >= m.T.target ? 'Ahead by' : 'Short by', Math.abs(m.T.net - m.T.target))],
      charts: [chart('Achievement', C.gauge(m.T.achieved, 'of target achieved'), m.branchName), chart('Actual against target by branch', C.bullet(b.map((x) => ({ name: x.name, value: x.net, target: x.target }))), 'Thin bar is actual, wide bar is target', wide), chart('Running total', C.line(L(cum), [{ name: 'Actual', data: vals(cum, 'a') }, { name: 'Target', data: vals(cum, 'g'), color: 'mute' }]), 'Monthly target spread evenly over days', wide), chart('Over or under target', C.diverging(b.map((x) => ({ name: x.name, value: x.achieved - 1 })))), chart('Monthly target and actual', C.grouped(L(w), [{ name: 'Actual', data: vals(w, 'net') }, { name: 'Target', data: vals(w, 'target'), color: 'mute' }]), '12 months; this month is to date', wide)],
      columns: [txt('name', 'Branch'), col('target', 'Target', 'inrFull', true), col('net', 'Actual', 'inrFull', true), col('gap', 'Difference', 'inrFull', true), col('achieved', 'Achieved', 'pct')], rows: b.map((x) => ({ ...x, gap: x.net - x.target })) }
  } },
]
