import { C, col, txt, kpi, chart, wide, bItems, catItems, catTree, payItems, reasonItems, trend, days, weekdays, sortBy, sum, ratio, growth, DOW, names, vals, profitSteps, groupBy, fmtDate } from './kit.js'

const prevSeries = (m) => { const src = m.P && m.len >= 14 ? m.series('day', m.all.filter((r) => r.date < m.from)).slice(-m.len) : null; return src }

export const dashboard = {
  id: 'dashboard', title: 'Dashboard', desc: 'How the business is doing at a glance.',
  build(m) {
    const { T, P } = m, t = trend(m), wd = weekdays(m), daily = days(m, 60), prev = prevSeries(m)
    return {
      kpis: [
        kpi('Net sales', T.net, 'inr', P?.net, { spark: vals(t.rows, 'net') }), kpi('Net profit', T.np, 'inr', P?.np, { spark: vals(t.rows, 'np') }), kpi('Bills', T.bills, 'num', P?.bills, { spark: vals(t.rows, 'bills') }),
        kpi('Average bill', T.aov, 'inrFull', P?.aov, { spark: vals(t.rows, 'aov') }), kpi('Visitors', T.visitors, 'num', P?.visitors, { spark: vals(t.rows, 'visitors') }), kpi('Conversion', T.conv, 'pct', P?.conv, { spark: vals(t.rows, 'conv') }),
      ],
      charts: [
        m.grain === 'day' && prev
          ? chart('Net sales against the previous period', C.area(m.trend.map((r) => r.label), [{ name: 'This period', data: vals(m.trend, 'net') }, { name: 'Previous period', data: vals(prev, 'net'), color: 'mute' }]), 'Day by day', wide)
          : chart('Net sales', C.area(t.rows.map((r) => r.label), [{ name: 'Net sales', data: vals(t.rows, 'net') }]), t.sub, wide),
        chart('Sales target', C.gauge(T.achieved, 'of target achieved'), 'Set targets under Sales targets'),
        m.isAll ? chart('Branch sales', C.bars(bItems(m, 'net')), 'Ranked by net sales') : chart(`${m.branchName} among all branches`, C.bars(bItems(m, 'net')), 'Ranked by net sales'),
        chart('Payment modes', C.donut(payItems(m)), 'Collections including GST'),
        chart('Category mix', C.treemap(catTree(m)), 'Box size is net sales', wide),
        chart('From sales to profit', C.waterfall(profitSteps(m)), 'What each cost takes away', wide),
        chart('Busy hours', C.radial(m.hours.map((h) => ({ name: h.label, value: h.net }))), 'Net sales round the clock'),
        chart('Visitors to bills', C.funnel([{ name: 'Visitors', value: T.visitors }, { name: 'Bills', value: T.bills }, { name: 'UPI bills (est.)', value: T.bills * ratio(T.pay[0], sum(T.pay, (v) => v)) }]), 'UPI bills estimated from UPI share of value'),
        chart('Average day by weekday', C.columns(wd.map((d) => ({ name: d.name, value: d.net }))), 'Mean net sales'),
        chart('Daily sales calendar', C.calendar(daily.map((d) => [d.key, d.net])), 'See the scale below sales', wide),
      ],
      tableTitle: 'Branch summary',
      columns: [txt('name', 'Branch'), col('net', 'Net sales', 'inrFull', true), col('target', 'Target', 'inrFull', true), col('achieved', 'Achieved', 'pct'), col('bills', 'Bills', 'num', true), col('gm', 'Gross margin', 'pct'), col('np', 'Net profit', 'inrFull', true), col('conv', 'Conversion', 'pct')],
      rows: sortBy(m.isAll ? m.branches : m.branches.filter((b) => b.selected), 'net'),
    }
  },
}

export const hourly = {
  id: 'hourly', title: 'Hourly sales', desc: 'When customers buy, by hour and weekday.',
  build(m) {
    const H = m.hours, peak = sortBy(H, 'net')[0], quiet = sortBy(H, 'net', 1)[0], wd = weekdays(m), n = m.T.days || 1
    const part = [['Morning (7–11)', 7, 11], ['Midday (11–3)', 11, 15], ['Evening (3–7)', 15, 19], ['Night (7–11)', 19, 23]].map(([name, a, z]) => ({ name, value: sum(H.filter((h) => h.h >= a && h.h < z), 'net') }))
    let run = 0
    const wk = (weekend) => H.map((h) => sum(m.pick(m.S.hourly).filter((r) => r.h === h.h && (r.w > 4) === weekend), 'net'))
    const share = (a) => { const t = sum(a, (v) => v) || 1; return a.map((v) => v / t) }
    return {
      kpis: [kpi('Busiest hour', peak.label, 'text', undefined, { note: `${(peak.share * 100).toFixed(1)}% of sales` }), kpi('Quietest hour', quiet.label, 'text', undefined, { note: `${(quiet.share * 100).toFixed(1)}% of sales` }), kpi('Sales per open hour', m.T.net / n / H.length / m.ids.length, 'inr', undefined, { note: 'Per branch' }), kpi('Bills per open hour', m.T.bills / n / H.length / m.ids.length, 'num1', undefined, { note: 'Per branch' })],
      charts: [
        chart('Hour and weekday', C.heatmap(H.map((h) => h.label), DOW, m.hourGrid('net')), 'Net sales; see the scale below', wide),
        chart('Sales round the clock', C.radial(H.map((h) => ({ name: h.label, value: h.net, hot: h === peak }))), 'Busiest hour highlighted'),
        chart('Sales by hour', C.columns(H.map((h) => ({ name: h.label, value: h.net }))), 'Net sales in the period', wide),
        chart('Part of the day', C.rose(part), 'Share of net sales'),
        chart('Sales built up through the day', C.step(H.map((h) => h.label), [{ name: 'Share of the day', data: H.map((h) => (run += h.share)) }], 'pct', { area: true }), 'Running share of net sales'),
        chart('Weekday and weekend pattern', C.line(H.map((h) => h.label), [{ name: 'Weekdays', data: share(wk(false)) }, { name: 'Weekend', data: share(wk(true)) }], 'pct', { smooth: true }), 'Share of sales in each hour'),
        chart('Average bill by hour', C.lollipop(H.map((h) => ({ name: h.label, value: h.aov })), 'inrFull'), 'Net sales per bill'),
        chart('Spread of daily sales', C.boxplot(wd.map((d) => ({ name: d.name, values: d.list.length ? vals(d.list, 'net') : [0] }))), 'Low, middle and high days for each weekday', wide),
      ],
      columns: [txt('label', 'Hour'), col('net', 'Net sales', 'inrFull', true), col('share', 'Share', 'pct', true), col('bills', 'Bills', 'num', true), col('aov', 'Average bill'), col('visitors', 'Visitors', 'num', true), col('conv', 'Conversion', 'pct')], rows: H,
    }
  },
}

export const discounts = {
  id: 'discounts', title: 'Discounts, complimentary & refunds', desc: 'What is given away, where and why.',
  build(m) {
    const { T, P } = m, t = trend(m), cs = m.cashiers.map((c) => ({ ...c, rate: ratio(c.disc, c.net) }))
    const given = T.disc + T.comp + T.refund
    const b = m.branches.map((x) => ({ ...x, dr: x.disc / x.gross, cr: x.comp / x.gross, rr: x.refund / x.gross, given: x.disc + x.comp + x.refund }))
    return {
      kpis: [kpi('Discounts', T.disc, 'inr', P?.disc, { invert: true }), kpi('Complimentary', T.comp, 'inr', P?.comp, { invert: true, note: 'At menu price' }), kpi('Refunds', T.refund, 'inr', P?.refund, { invert: true }), kpi('Given away, of gross', given / T.gross, 'pct', P && (P.disc + P.comp + P.refund) / P.gross, { invert: true })],
      charts: [
        chart('Trend', C.stackedArea(t.rows.map((r) => r.label), [{ name: 'Discounts', data: vals(t.rows, 'disc') }, { name: 'Complimentary', data: vals(t.rows, 'comp') }, { name: 'Refunds', data: vals(t.rows, 'refund') }]), t.sub, wide),
        chart('Why discounts were given', C.donut(reasonItems(m, 'discount')), 'By reason'),
        chart('Reason and branch', C.sankey(m.reasons.filter((r) => r.kind === 'discount').map((r) => [r.reason, m.nameOf[r.b], r.amount])), 'Where each discount type goes', wide),
        chart('Complimentary reasons', C.rose(reasonItems(m, 'complimentary')), 'At menu price'),
        chart('Refund reasons', C.pareto(sortBy(reasonItems(m, 'refund'), 'value')), 'Fix the left-hand bars first'),
        chart('Gross to net sales', C.waterfall([{ name: 'Gross sales', value: T.gross, total: true }, { name: 'Discounts', value: -T.disc }, { name: 'Refunds', value: -T.refund }, { name: 'Net sales', value: T.net, total: true }]), 'Complimentary items are not billed'),
        chart('Rates by branch', C.heatmap(['Discount', 'Complimentary', 'Refund'], names(b), b.flatMap((x, y) => [[0, y, x.dr], [1, y, x.cr], [2, y, x.rr]]), 'pct'), 'Percentage of gross sales'),
        chart('Cashiers: sales and discounts', C.bubble(cs.map((c) => ({ name: c.name, x: c.net, y: c.rate, size: c.refund })), 'Net sales', 'Discount rate', 'inr', 'pct', 'inr', 'Refunds', { labels: m.ids.length < 3 }), 'Bubble size is refunds. High and left deserves a look', wide),
      ],
      tableTitle: 'By branch',
      columns: [txt('name', 'Branch'), col('gross', 'Gross sales', 'inrFull', true), col('disc', 'Discounts', 'inrFull', true), col('dr', 'Discount rate', 'pct'), col('comp', 'Complimentary', 'inrFull', true), col('refund', 'Refunds', 'inrFull', true), col('rr', 'Refund rate', 'pct'), col('net', 'Net sales', 'inrFull', true)],
      rows: m.isAll ? sortBy(b, 'given') : b.filter((x) => x.selected),
    }
  },
}

export const productPerformance = {
  id: 'products', title: 'Product performance', desc: 'What sells, what earns and what is slipping.',
  build(m) {
    const ps = sortBy(m.products, 'revenue'), top = ps.slice(0, 10), t = trend(m), movers = sortBy(ps.filter((p) => p.growth != null && p.prevQty > 5), 'growth'), mv = [...new Set([...movers.slice(0, 6), ...movers.slice(-6)])]
    const top5 = ps.slice(0, 5)
    return {
      kpis: [kpi('Best seller by value', ps[0].name, 'text', undefined, { note: `${(ratio(ps[0].revenue, m.T.net) * 100).toFixed(1)}% of net sales` }), kpi('Units sold', sum(ps, 'qty'), 'num', m.P && sum(ps, 'prevQty')), kpi('Gross margin', m.T.gm, 'pct', m.P?.gm), kpi('Top 10 share', sum(top, 'revenue') / m.T.net, 'pct')],
      charts: [
        chart('Categories and products', C.sunburst(catTree(m, 'revenue', 5)), 'Net sales, top five products in each', { tall: true }),
        chart('Category sales over time', C.river(t.rows.map((r) => (r.key.length === 7 ? r.key + '-01' : r.key)), m.S.categories.map((c) => ({ name: c.name, color: c.id, data: t.rows.map((r) => r.cat[c.id]) }))), `${t.sub}. Band width is net sales`, { wide: true, tall: true }),
        chart('Volume and margin', C.bubble(ps.map((p) => ({ name: p.name, x: p.qty, y: p.margin, size: p.revenue })), 'Units sold', 'Gross margin', 'num', 'pct', 'inr', 'Net sales', { labels: true }), 'Bubble size is net sales', wide),
        chart('Top 10 products', C.lollipop(top.map((p) => ({ name: p.name, value: p.revenue }))), 'By net sales'),
        chart('How concentrated are sales?', C.pareto(ps.slice(0, 25).map((p) => ({ name: p.name, value: p.revenue }))), 'Top 25 products', wide),
        movers.length ? chart('Biggest movers', C.diverging(mv.map((p) => ({ name: p.name, value: p.growth }))), 'Change from the previous period') : null,
        chart('Category strengths', C.radar(m.S.categories.map((c) => ({ name: c.name, max: 1 })), [{ name: 'Net sales', values: norm(vals(m.catTotals, 'revenue')), raw: m.catTotals.map((c) => `${(c.share * 100).toFixed(1)}% of sales`) }, { name: 'Gross margin', values: norm(vals(m.catTotals, 'margin')), raw: m.catTotals.map((c) => `${((c.margin || 0) * 100).toFixed(1)}%`) }]), 'Each scaled to its best category'),
        chart('Top 5 across branches', C.stacked(names(m.branches), top5.map((p, i) => ({ name: p.name, color: i, data: m.branches.map((b) => m.branchProducts.find((r) => r.b === b.id && r.p === p.id).revenue) })), 'inr', { horizontal: true }), 'Net sales, all branches', wide),
      ],
      columns: [txt('sku', 'SKU'), txt('name', 'Product'), txt('category', 'Category'), col('qty', 'Units', 'num', true), col('revenue', 'Net sales', 'inrFull', true), col('profit', 'Gross profit', 'inrFull', true), col('margin', 'Margin', 'pct'), col('growth', 'Change', 'pct')], rows: ps,
    }
  },
}
const norm = (a) => { const x = Math.max(...a) || 1; return a.map((v) => Math.max(0, (v || 0) / x)) }

export const stockAudit = {
  id: 'audit', title: 'Stock audit', desc: 'Counted stock against what the system expects.',
  build(m) {
    const A = m.audits, sys = sum(A, 'system'), v = sum(A, 'variance'), cats = m.S.categories
    const byCat = cats.map((c) => { const g = A.filter((a) => a.cat === c.id); return { name: c.name, color: c.id, value: -sum(g, 'variance'), system: sum(g, 'system'), physical: sum(g, 'physical') } })
    const bb = m.S.branches.map((b) => { const g = m.S.audits.filter((a) => a.b === b.id); return { id: b.id, name: b.name, hot: b.id === m.branch, system: sum(g, 'system'), value: -sum(g, 'variance'), accuracy: 1 + sum(g, 'variance') / sum(g, 'system') } })
    const wk = [...groupBy(A, (a) => a.date)].sort((x, y) => (x[0] < y[0] ? -1 : 1)).map(([d, g]) => ({ d, acc: 1 + sum(g, 'variance') / sum(g, 'system'), v: -sum(g, 'variance') }))
    const { T } = m
    return {
      kpis: [kpi('Stock accuracy', 1 + v / sys, 'pct'), kpi('Missing stock', -v, 'inr', undefined, { note: 'At cost' }), kpi('Stock on hand', T.stockClose, 'inr', undefined, { note: `At cost on ${fmtDate(m.to)}` }), kpi('Counts done', new Set(A.map((a) => a.b + a.date)).size, 'num')],
      charts: [
        chart('Accuracy', C.gauge(1 + v / sys, 'of expected value found', { max: 1 }), 'All counts in the period'),
        chart('Expected and counted', C.dumbbell(byCat.map((c) => ({ name: c.name, a: c.physical, b: c.system })), 'Counted', 'Expected'), 'Value at cost by category', wide),
        chart('Where stock goes missing', C.heatmap(names(cats), names(m.S.branches), m.S.branches.flatMap((b, y) => cats.map((c, x) => [x, y, -sum(m.S.audits.filter((a) => a.b === b.id && a.cat === c.id), 'variance')]))), 'Shortage at cost, all branches', wide),
        chart('Shortage by category', C.rose(byCat), 'At cost'),
        chart('Stock roll-forward', C.waterfall([{ name: 'Opening', value: T.stockOpen, total: true }, { name: 'Produced', value: T.produced }, { name: 'Sold', value: -T.cogs }, { name: 'Wastage', value: -T.waste }, { name: 'Shrinkage', value: -T.shrink }, { name: 'Free items', value: -T.compCost }, { name: 'Closing', value: T.stockClose, total: true }]), 'Opening to closing, at cost', wide),
        chart('Branch accuracy', C.lollipop(sortBy(bb, 'accuracy').map((b) => ({ name: b.name, value: b.accuracy, hot: b.hot })), 'pct'), 'Counted as a share of expected'),
        chart('Size of each shortage', C.histogram(A.map((a) => -a.variance), 'inr', 'Counts'), 'How many counts fall in each range'),
        chart('Shortage per count date', C.step(wk.map((w) => fmtDate(w.d)), [{ name: 'Shortage', data: vals(wk, 'v') }]), 'At cost', wide),
      ],
      columns: [col('date', 'Date', 'date'), txt('branch', 'Branch'), txt('category', 'Category'), col('system', 'Expected', 'inrFull'), col('physical', 'Counted', 'inrFull'), col('variance', 'Difference', 'inrFull', true), col('pc', 'Difference %', 'pct'), txt('auditor', 'Counted by')],
      rows: A.map((a) => ({ ...a, branch: m.nameOf[a.b], category: cats[a.cat].name, pc: a.variance / a.system })).sort((x, y) => (x.date < y.date ? 1 : -1)),
    }
  },
}

export const footfall = {
  id: 'footfall', title: 'Footfall & conversion', desc: 'How many people visit and how many buy.',
  build(m) {
    const { T, P } = m, t = trend(m), H = m.hours, wd = weekdays(m), d = days(m, 28)
    const missed = T.visitors - T.bills
    return {
      kpis: [kpi('Visitors', T.visitors, 'num', P?.visitors), kpi('Bills', T.bills, 'num', P?.bills), kpi('Conversion', T.conv, 'pct', P?.conv), kpi('Sales per visitor', T.spv, 'inrFull', P?.spv)],
      charts: [
        chart('Visitors and buyers', C.area(t.rows.map((r) => r.label), [{ name: 'Visitors', data: vals(t.rows, 'visitors') }, { name: 'Bills', data: vals(t.rows, 'bills') }], 'num'), t.sub, wide),
        chart('Conversion', C.gauge(T.conv, 'of visitors buy', { max: 1 }), 'Bills ÷ visitors'),
        chart('Visitors by branch', C.pictorial(bItems(m, 'visitors')), 'Each figure is an equal share of visitors', wide),
        chart('Out of every 100 visitors', C.waffle([{ name: 'Buy', value: T.bills }, { name: 'Leave without buying', value: missed, color: 'mute' }]), 'One square is 1%'),
        chart('Visitors by hour and weekday', C.heatmap(H.map((h) => h.label), DOW, m.hourGrid('visitors'), 'num'), 'See the scale below visitors', wide),
        chart('Conversion by branch', C.rings(sortBy(m.branches, 'conv', 1).map((b) => ({ name: b.name, value: b.conv, hot: b.selected }))), 'Outer ring is the best'),
        chart('Do more visitors mean more sales?', C.scatter(d.map((r) => ({ name: r.label, x: r.visitors, y: r.net })), 'Visitors', 'Net sales', 'num', 'inr'), 'Each dot is one day'),
        chart('Conversion by hour', C.line(H.map((h) => h.label), [{ name: 'Conversion', data: vals(H, 'conv') }], 'pct', { smooth: true, scale: true }), 'Dips show when queues or stock may lose buyers'),
        chart('Average visitors by weekday', C.columns(wd.map((x) => ({ name: x.name, value: x.visitors })), 'num'), 'Per day'),
      ],
      tableTitle: 'By branch',
      columns: [txt('name', 'Branch'), col('visitors', 'Visitors', 'num', true), col('bills', 'Bills', 'num', true), col('conv', 'Conversion', 'pct'), col('aov', 'Average bill'), col('spv', 'Sales per visitor'), col('change', 'Visitor change', 'pct')],
      rows: sortBy(m.isAll ? m.branches : m.branches.filter((b) => b.selected), 'visitors').map((b) => ({ ...b, change: growth(b.visitors, b.prev?.visitors) })),
    }
  },
}
