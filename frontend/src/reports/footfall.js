import { C, col, txt, kpi, chart, wide, bItems, trend, days, weekdays, sortBy, sum, ratio, growth, names, vals, compareNote, DOW } from './kit.js'
const L = (r) => r.map((x) => x.label)
const F = [col('visitors', 'Visitors', 'num', true), col('bills', 'Bills', 'num', true), col('conv', 'Conversion', 'pct'), col('spv', 'Sales per visitor')]
export default [
  { id: 'daily', title: 'Daily footfall report', build(m) {
    const d = days(m, 28), wd = weekdays(m), pk = sortBy(m.series('day'), 'visitors')[0]
    return { kpis: [kpi('Visitors', m.T.visitors, 'num', m.P?.visitors), kpi('Average day', m.T.visitors / m.T.days, 'num', m.P && m.P.visitors / m.P.days), kpi('Busiest day', pk.label, 'text', undefined, { note: `${pk.visitors.toLocaleString('en-IN')} visitors` })],
      charts: [chart('Visitors each day', C.area(L(d), [{ name: 'Visitors', data: vals(d, 'visitors') }], 'num'), 'At least 28 days shown', wide), chart('Weekday spread', C.boxplot(wd.map((x) => ({ name: x.name, values: vals(x.list, 'visitors') })), 'num')), chart('Calendar', C.calendar(days(m, 90).map((r) => [r.key, r.visitors]), 'num'), 'At least 90 days shown', wide), chart('Average by weekday', C.radial(wd.map((x) => ({ name: x.name, value: x.visitors })), 'num'))],
      columns: [col('key', 'Date', 'date'), ...F], rows: m.series('day').reverse() }
  } },
  { id: 'hourly', title: 'Hourly footfall report', build(m) {
    const H = m.hours, n = m.T.days || 1, pk = sortBy(H, 'visitors')[0]
    return { kpis: [kpi('Busiest hour', pk.label, 'text'), kpi('Visitors in that hour', pk.visitors / n, 'num', undefined, { note: 'Average per day' }), kpi('Best conversion hour', sortBy(H, 'conv')[0].label, 'text')],
      charts: [chart('Visitors and bills', C.grouped(L(H), [{ name: 'Visitors', data: H.map((h) => h.visitors / n) }, { name: 'Bills', data: H.map((h) => h.bills / n) }], 'num'), 'Average per day', wide), chart('Clock view', C.radial(H.map((h) => ({ name: h.label, value: h.visitors, hot: h === pk })), 'num')), chart('Hour and weekday', C.heatmap(L(H), DOW, m.hourGrid('visitors'), 'num'), undefined, wide), chart('Conversion by hour', C.line(L(H), [{ name: 'Conversion', data: vals(H, 'conv') }], 'pct', { smooth: true, scale: true }), 'Axis does not start at zero')],
      columns: [txt('label', 'Hour'), ...F], rows: H }
  } },
  { id: 'branch', title: 'Branch-wise footfall', build(m) {
    const b = sortBy(m.branches, 'visitors').map((x) => ({ ...x, change: growth(x.visitors, x.prev?.visitors), share: x.visitors / sum(m.branches, 'visitors') }))
    return { note: compareNote(m), kpis: [kpi('Visitors', m.T.visitors, 'num', m.P?.visitors), kpi('Busiest branch', b[0].name, 'text'), kpi('Best conversion', sortBy(b, 'conv')[0].name, 'text')],
      charts: [chart('Visitors', C.pictorial(bItems(m, 'visitors')), 'Each figure is an equal share of visitors', wide), chart('Conversion', C.rings(sortBy(b, 'conv', 1).map((x) => ({ name: x.name, value: x.conv, hot: x.selected })))), chart('Visitors and conversion', C.bubble(b.map((x) => ({ name: x.name, x: x.visitors, y: x.conv, size: x.net, hot: x.selected })), 'Visitors', 'Conversion', 'num', 'pct', 'inr', 'Net sales'), 'Bubble size is net sales', wide), b[0].change != null && chart('Change in visitors', C.diverging(sortBy(b, 'change').map((x) => ({ name: x.name, value: x.change }))), 'From the previous period')],
      columns: [txt('name', 'Branch'), ...F, col('share', 'Share', 'pct', true), col('change', 'Change', 'pct')], rows: b }
  } },
  { id: 'sales-per-visitor', title: 'Sales per visitor report', build(m) {
    const t = trend(m), H = m.hours, b = sortBy(m.branches, 'spv'), P = m.P
    const steps = P && [{ name: 'Previous', value: P.spv, total: true }, { name: 'Conversion', value: (m.T.conv - P.conv) * P.aov }, { name: 'Average bill', value: (m.T.aov - P.aov) * m.T.conv }, { name: 'Current', value: m.T.spv, total: true }]
    return { note: compareNote(m), kpis: [kpi('Sales per visitor', m.T.spv, 'inrFull', P?.spv), kpi('Conversion', m.T.conv, 'pct', P?.conv), kpi('Average bill', m.T.aov, 'inrFull', P?.aov)],
      charts: [chart('Over time', C.line(L(t.rows), [{ name: 'Sales per visitor', data: vals(t.rows, 'spv') }], 'inrFull', { scale: true }), `${t.sub}. Axis does not start at zero`, wide), chart('By branch', C.lollipop(bItems(m, 'spv'), 'inrFull')), steps && chart('What changed it', C.waterfall(steps, 'inrFull'), 'Conversion and average bill effects'), chart('By hour', C.columns(H.map((h) => ({ name: h.label, value: h.spv })), 'inrFull'), undefined, wide), chart('Branch profile', C.parallel([{ name: 'Visitors', fmt: 'num' }, { name: 'Conversion', fmt: 'pct' }, { name: 'Average bill', fmt: 'inrFull' }, { name: 'Per visitor', fmt: 'inrFull' }], b.map((x) => ({ name: x.name, values: [x.visitors, x.conv, x.aov, x.spv], hot: x.selected }))), 'Each line is a branch', wide)],
      columns: [txt('name', 'Branch'), col('visitors', 'Visitors', 'num', true), col('net', 'Net sales', 'inrFull', true), col('conv', 'Conversion', 'pct'), col('aov', 'Average bill'), col('spv', 'Sales per visitor')], rows: b }
  } },
  { id: 'vs-sales', title: 'Footfall vs sales report', build(m) {
    const d = days(m, 28), f0 = d[0], ds = m.series('day')
    const n = d.length, mx = sum(d, 'visitors') / n, my = sum(d, 'net') / n, r = sum(d, (x) => (x.visitors - mx) * (x.net - my)) / Math.sqrt(sum(d, (x) => (x.visitors - mx) ** 2) * sum(d, (x) => (x.net - my) ** 2))
    return { kpis: [kpi('Visitors', m.T.visitors, 'num', m.P?.visitors), kpi('Net sales', m.T.net, 'inr', m.P?.net), kpi('Link between them', r, 'num1', undefined, { note: '1 means they move together, 0 means no link' })],
      charts: [chart('Each day', C.scatter(d.map((x) => ({ name: x.label, x: x.visitors, y: x.net })), 'Visitors', 'Net sales', 'num', 'inr'), 'Days above the crowd sold more per visitor'), chart('Moving together?', C.line(L(d), [{ name: 'Visitors', data: d.map((x) => x.visitors / f0.visitors * 100) }, { name: 'Net sales', data: d.map((x) => x.net / f0.net * 100) }], 'num', { scale: true }), 'Both set to 100 on the first day', wide), chart('Visitors and sales by hour', C.butterfly(L(m.hours), { name: 'Share of visitors', data: m.hours.map((h) => h.visitors / m.T.visitors) }, { name: 'Share of sales', data: vals(m.hours, 'share') }, 'pct'), 'Longer left means lost chances', { tall: true }), chart('From visitor to sale', C.funnel([{ name: 'Visitors', value: m.T.visitors }, { name: 'Bills', value: m.T.bills }]), undefined), chart('Sales per visitor, spread of days', C.histogram(vals(d, 'spv'), 'inrFull'))],
      columns: [col('key', 'Date', 'date'), ...F, col('net', 'Net sales', 'inrFull', true)], rows: ds.reverse() }
  } },
  { id: 'peak', title: 'Peak visitor hours report', build(m) {
    const n = m.T.days || 1, rows = m.S.branches.filter((b) => m.ids.includes(b.id)).map((b) => { const h = m.hourKeys.map((k, i) => ({ label: m.hours[i].label, i, v: sum(m.S.hourly.filter((r) => r.b === b.id && r.h === k), 'visitors') })), s = sortBy(h, 'v'), tot = sum(h, 'v'); return { name: b.name, h, first: s[0].label, second: s[1].label, quiet: s.at(-1).label, peakV: s[0].v / n, share: (s[0].v + s[1].v + s[2].v) / tot } })
    const top = sortBy(m.hours, 'visitors').slice(0, 3)
    return { kpis: top.map((h, i) => kpi(['Busiest hour', 'Second busiest', 'Third busiest'][i], h.label, 'text', undefined, { note: `${Math.round(h.visitors / n).toLocaleString('en-IN')} visitors a day` })),
      charts: [chart('Branch and hour', C.heatmap(L(m.hours), names(rows), rows.flatMap((r, y) => r.h.map((h) => [h.i, y, h.v / n])), 'num'), 'Average visitors a day', wide), chart('Peak hours', C.radial(m.hours.map((h) => ({ name: h.label, value: h.visitors, hot: top.includes(h) })), 'num'), 'Top three highlighted'), chart('Weekday by hour', C.stackedArea(L(m.hours), DOW.map((name, w) => ({ name, color: w, data: m.hourKeys.map((_, i) => m.hourGrid('visitors').find((c) => c[0] === i && c[1] === w)[2]) })), 'num'), 'Visitors in the period', wide), chart('Visitors at the peak', C.lollipop(sortBy(rows, 'peakV').map((r) => ({ name: r.name, value: r.peakV })), 'num'), 'In the busiest hour, per day')],
      columns: [txt('name', 'Branch'), txt('first', 'Busiest hour'), txt('second', 'Second busiest'), txt('quiet', 'Quietest hour'), col('peakV', 'Visitors at peak', 'num1'), col('share', 'Top 3 hours share', 'pct')], rows }
  } },
]
