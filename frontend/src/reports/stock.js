import { C, col, txt, kpi, chart, wide, bItems, trend, days, sortBy, sum, ratio, names, vals, fmtDate } from './kit.js'
const P = [txt('sku', 'SKU'), txt('name', 'Product'), txt('category', 'Category')]
const it = (l, k) => l.map((p) => ({ name: p.name, value: p[k] }))
const cat = (m, l, k) => m.S.categories.map((c) => ({ name: c.name, color: c.id, value: sum(l.filter((p) => p.cat === c.id), k) }))
const tree = (m, l, k) => m.S.categories.map((c) => ({ name: c.name, color: c.id, children: sortBy(l.filter((p) => p.cat === c.id && p[k] > 0), k).map((p) => ({ name: p.name, value: p[k] })) }))
const flow = (T) => [{ name: 'Opening', value: T.stockOpen, total: true }, { name: 'Produced', value: T.produced }, { name: 'Sold', value: -T.cogs }, { name: 'Wastage', value: -T.waste }, { name: 'Shrinkage', value: -T.shrink }, { name: 'Free items', value: -T.compCost }, { name: 'Closing', value: T.stockClose, total: true }]
/** One row per branch and product so an item idle at one branch is not hidden by another */
const items = (m) => m.pick(m.branchProducts).map((r) => { const pr = m.S.products[r.p]; return { ...r, name: pr.name, sku: pr.sku, category: m.S.categories[pr.cat].name, branch: m.nameOf[r.b], value: r.close * pr.cost, cover: r.qty ? r.close / (r.qty / m.len) : null, full: `${pr.name} · ${m.nameOf[r.b]}` } })

const snapshotReport = (id, title, when, k) => ({ id, title, build(m) {
  const date = when === 'open' ? m.from : m.to
  const p = sortBy(m.products.map((x) => ({ ...x, units: x[k], value: x[k] * x.unitCost, retail: x[k] * x.price })), 'value')
  const tot = sum(p, 'value'), c = cat(m, p, 'value')
  const branches = m.branches.map((b) => ({ name: b.name, value: when === 'open' ? b.stockOpen : b.stockClose, hot: b.selected }))
  const label = when === 'open' ? 'Opening' : 'Closing'
  return { kpis: [kpi(`${label} stock`, tot, 'inr', undefined, { note: `At cost, ${when === 'open' ? 'start' : 'end'} of ${fmtDate(date)}` }), kpi('Value at menu price', sum(p, 'retail')), kpi('Largest category', sortBy(c, 'value')[0].name, 'text')],
    charts: when === 'open'
      ? [chart('What the stock is', C.treemap(tree(m, p, 'value')), 'At cost', wide), chart('By category', C.rose(c)), chart('By branch', C.lollipop(sortBy(branches, 'value')), 'All branches'), chart('Opening value each day', C.step(days(m).map((r) => r.label), [{ name: 'Opening stock', data: vals(days(m), 'stockOpen') }], 'inr', { scale: true }), 'Axis does not start at zero', wide)]
      : [chart('What the stock is', C.sunburst(tree(m, p, 'value')), 'At cost', { tall: true }), chart('Opening to closing', C.waterfall(flow(m.T)), 'At cost', { wide: true, tall: true }), chart('By branch', C.columns(sortBy(branches, 'value')), 'All branches', wide), chart('Opening and closing by category', C.dumbbell(m.S.categories.map((x) => ({ name: x.name, a: sum(m.products.filter((q) => q.cat === x.id), (q) => q.open * q.unitCost), b: sum(m.products.filter((q) => q.cat === x.id), (q) => q.close * q.unitCost) })), 'Opening', 'Closing'))],
    columns: [...P, col('units', 'Units', 'num1'), col('unitCost', 'Unit cost'), col('value', 'Value at cost', 'inrFull', true), col('retail', 'Value at menu price', 'inrFull', true)], rows: p }
} })

export default [
  snapshotReport('opening', 'Opening stock report', 'open', 'open'),
  snapshotReport('closing', 'Closing stock report', 'close', 'close'),
  { id: 'ledger', title: 'Stock ledger report', build(m) {
    const d = m.series('day'), t = days(m), out = (r) => r.cogs + r.waste + r.shrink + r.compCost
    return { kpis: [kpi('Opening', m.T.stockOpen), kpi('Added', m.T.produced), kpi('Used', out(m.T)), kpi('Closing', m.T.stockClose)],
      charts: [chart('In and out each day', C.grouped(t.map((r) => r.label), [{ name: 'Added', data: vals(t, 'produced') }, { name: 'Used', data: t.map(out) }]), 'At cost', wide), chart('Balance', C.area(t.map((r) => r.label), [{ name: 'Closing stock', data: vals(t, 'stockClose') }], 'inr', { area: false, scale: true }), 'Axis does not start at zero'), chart('Stock roll-forward', C.waterfall(flow(m.T)), 'At cost', wide), chart('Where used stock went', C.donut([{ name: 'Sold', value: m.T.cogs }, { name: 'Wastage', value: m.T.waste }, { name: 'Shrinkage', value: m.T.shrink }, { name: 'Complimentary', value: m.T.compCost }]))],
      columns: [col('key', 'Date', 'date'), col('stockOpen', 'Opening'), col('produced', 'Added', 'inrFull', true), col('cogs', 'Sold', 'inrFull', true), col('waste', 'Wastage', 'inrFull', true), col('shrink', 'Shrinkage', 'inrFull', true), col('compCost', 'Complimentary', 'inrFull', true), col('stockClose', 'Closing')], rows: d.reverse() }
  } },
  { id: 'movement', title: 'Stock movement report', build(m) {
    const p = sortBy(m.products, 'produced').map((x) => ({ ...x, wr: ratio(x.waste, x.produced), pc: x.produced * x.unitCost })), cats = m.S.categories, links = cats.flatMap((c) => { const g = m.products.filter((x) => x.cat === c.id), v = (k) => sum(g, (x) => x[k] * x.unitCost); return [[c.name, 'Sold', v('qty')], [c.name, 'Wasted', v('waste')], [c.name, 'Missing', v('shrink')], [c.name, 'Complimentary', v('comp')]] })
    return { kpis: [kpi('Units produced', sum(p, 'produced'), 'num'), kpi('Units sold', sum(p, 'qty'), 'num'), kpi('Sell-through', sum(p, 'qty') / (sum(p, 'open') + sum(p, 'produced')), 'pct'), kpi('Units wasted', sum(p, 'waste'), 'num')],
      charts: [chart('Where stock goes', C.sankey(links, 'inr', Object.fromEntries(cats.map((c) => [c.name, c.id]))), 'At cost', { wide: true, tall: true }), chart('Produced and sold', C.butterfly(names(p.slice(0, 12)), { name: 'Produced', data: vals(p.slice(0, 12), 'produced') }, { name: 'Sold', data: vals(p.slice(0, 12), 'qty') }, 'num'), 'Top 12, units', { tall: true }), chart('Wastage rate', C.lollipop(it(sortBy(p, 'wr').slice(0, 12), 'wr'), 'pct'), '12 highest'), chart('Production and wastage', C.scatter(p.map((x) => ({ name: x.name, x: x.produced, y: x.wr })), 'Units produced', 'Wastage rate', 'num', 'pct'), 'Each dot is a product', wide)],
      columns: [...P, col('open', 'Opening', 'num1'), col('produced', 'Produced', 'num1', true), col('qty', 'Sold', 'num', true), col('waste', 'Wasted', 'num1', true), col('shrink', 'Missing', 'num1', true), col('comp', 'Complimentary', 'num1', true), col('close', 'Closing', 'num1')], rows: p }
  } },
  { id: 'slow', title: 'Slow-moving stock report', build(m) {
    // Slow = holds more than twice its category's usual cover, or 20+ days, and is still selling
    const all = items(m).filter((r) => r.idleDays < 30), usual = m.S.categories.map((c) => { const v = all.filter((r) => r.cat === c.id && r.cover != null).map((r) => r.cover).sort((a, b) => a - b); return v[v.length >> 1] || 1 })
    const s = sortBy(all.filter((r) => r.cover == null || r.cover > Math.max(1, usual[r.cat] * 2) || r.cover > 20), 'value').map((r) => ({ ...r, usual: usual[r.cat] })), top = s.slice(0, 12)
    return { note: 'Slow means stock covers more than twice the usual days for its category, or more than 20 days.', kpis: [kpi('Slow items', s.length, 'num', undefined, { note: 'Branch and product pairs' }), kpi('Value tied up', sum(s, 'value'), 'inr', undefined, { note: 'At cost' }), kpi('Share of stock', sum(s, 'value') / m.T.stockClose, 'pct')],
      charts: s.length ? [chart('Largest slow items', C.bars(top.map((r) => ({ name: m.isAll ? r.full : r.name, value: r.value }))), 'At cost', { tall: true }), chart('Days of cover and value', C.bubble(s.filter((r) => r.cover != null).map((r) => ({ name: r.full, x: r.cover, y: r.value })), 'Days of cover', 'Value', 'num1', 'inr', undefined, undefined, { labels: false }), 'Each dot is one item at one branch', { wide: true, tall: true }), chart('By category', C.rose(cat(m, s, 'value').filter((x) => x.value))), chart('By branch', C.columns(sortBy(m.S.branches.filter((b) => m.ids.includes(b.id)).map((b) => ({ name: b.name, value: sum(s.filter((r) => r.b === b.id), 'value') })), 'value')), 'At cost', wide)] : [],
      columns: [txt('name', 'Product'), txt('branch', 'Branch'), txt('category', 'Category'), col('close', 'Units on hand', 'num1'), col('qty', 'Units sold', 'num'), col('cover', 'Days of cover', 'num1'), col('usual', 'Usual cover', 'num1'), col('value', 'Value at cost', 'inrFull', true)], rows: s }
  } },
  { id: 'dead', title: 'Dead stock report', build(m) {
    const s = sortBy(items(m).filter((r) => r.idleDays >= 30 && r.close > 0), 'value'), age = [['30–60 days', 30, 60], ['61–90 days', 61, 90], ['Over 90 days', 91, 1e9]].map(([name, a, z]) => ({ name, value: sum(s.filter((r) => r.idleDays >= a && r.idleDays <= z), 'value') }))
    return { note: 'Dead stock has had no sale for 30 days or more up to the end date.', kpis: [kpi('Dead items', s.length, 'num', undefined, { note: 'Branch and product pairs' }), kpi('Value stuck', sum(s, 'value'), 'inr', undefined, { note: 'At cost' }), kpi('Longest without a sale', s.length ? Math.max(...vals(s, 'idleDays')) : 0, 'days')],
      charts: s.length ? [chart('Age of dead stock', C.pie(age), 'Value at cost'), chart('Items', C.treemap(s.map((r) => ({ name: m.isAll ? r.full : r.name, value: r.value, color: 0 }))), 'Box size is value at cost', wide), chart('Days since last sale', C.lollipop(sortBy(s, 'idleDays').slice(0, 14).map((r) => ({ name: m.isAll ? r.full : r.name, value: r.idleDays })), 'days'), 'Longest first', { tall: true }), chart('Age and value', C.scatter(s.map((r) => ({ name: r.full, x: r.idleDays, y: r.value })), 'Days since last sale', 'Value', 'num', 'inr'), undefined, { wide: true, tall: true })] : [],
      columns: [txt('name', 'Product'), txt('branch', 'Branch'), txt('category', 'Category'), col('close', 'Units on hand', 'num1'), col('idleDays', 'Days since last sale', 'num'), col('value', 'Value at cost', 'inrFull', true)], rows: s }
  } },
]
