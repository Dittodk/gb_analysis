import { C, col, txt, kpi, chart, wide, catItems, catTree, trend, sortBy, sum, ratio, growth, names, vals, compareNote } from './kit.js'
const P = [txt('sku', 'SKU'), txt('name', 'Product'), txt('category', 'Category')]
const it = (l, k) => l.map((p) => ({ name: p.name, value: p[k] }))
const byCat = (m, l, k) => m.S.categories.map((c) => ({ name: c.name, color: c.id, value: sum(l.filter((p) => p.cat === c.id), k) })).filter((x) => x.value > 0)

export default [
  { id: 'top-quantity', title: 'Top 20 products by quantity', build(m) {
    const all = sortBy(m.products, 'qty'), t = all.slice(0, 20), q = sum(all, 'qty')
    return { kpis: [kpi('Most sold', t[0].name, 'text', undefined, { note: `${Math.round(t[0].qty).toLocaleString('en-IN')} units` }), kpi('Units in top 20', sum(t, 'qty'), 'num', m.P && sum(t, 'prevQty')), kpi('Share of all units', sum(t, 'qty') / q, 'pct')],
      charts: [chart('Units sold', C.lollipop(it(t, 'qty'), 'num'), undefined, { tall: true }), chart('Which categories they come from', C.sunburst(byCat(m, t, 'qty').map((c) => ({ ...c, children: t.filter((p) => m.S.categories[p.cat].name === c.name).map((p) => ({ name: p.name, value: p.qty })) })), 'num'), 'Units', { tall: true }), chart('Units and price', C.scatter(t.map((p) => ({ name: p.name, x: p.price, y: p.qty })), 'Menu price', 'Units', 'inrFull', 'num', { labels: true }), undefined, { tall: true }), chart('Running share', C.pareto(it(t, 'qty'), 'num'), 'Within the top 20', wide)],
      columns: [...P, col('qty', 'Units', 'num', true), col('share', 'Share of units', 'pct', true), col('prevQty', 'Previous units', 'num', true), col('g', 'Change', 'pct')], rows: t.map((p) => ({ ...p, share: p.qty / q, g: m.P ? growth(p.qty, p.prevQty) : null })) }
  } },
  { id: 'top-revenue', title: 'Top 20 products by revenue', build(m) {
    const t = sortBy(m.products, 'revenue').slice(0, 20)
    return { kpis: [kpi('Top earner', t[0].name, 'text'), kpi('Top 20 net sales', sum(t, 'revenue'), 'inr', m.P && sum(t, 'prevRevenue')), kpi('Share of net sales', sum(t, 'revenue') / m.T.net, 'pct')],
      charts: [chart('Net sales', C.bars(it(t, 'revenue')), undefined, { tall: true }), chart('Size of each product', C.treemap(t.map((p) => ({ name: p.name, value: p.revenue, color: p.cat }))), 'Colour is category', { wide: true, tall: true }), chart('Share by category', C.donut(byCat(m, t, 'revenue')), 'Within the top 20'), chart('Previous and current', C.dumbbell(t.map((p) => ({ name: p.name, a: p.prevRevenue, b: p.revenue })), 'Previous', 'Current'), undefined, { wide: true, tall: true })],
      columns: [...P, col('revenue', 'Net sales', 'inrFull', true), col('qty', 'Units', 'num', true), col('profit', 'Gross profit', 'inrFull', true), col('growth', 'Change', 'pct')], rows: t }
  } },
  { id: 'bottom', title: 'Bottom 20 products', build(m) {
    const t = sortBy(m.products, 'revenue', 1).slice(0, 20)
    return { kpis: [kpi('Lowest seller', t[0].name, 'text'), kpi('Bottom 20 net sales', sum(t, 'revenue')), kpi('Share of net sales', sum(t, 'revenue') / m.T.net, 'pct'), kpi('Stock tied up', sum(t, 'stockValue'), 'inr', undefined, { note: 'At cost' })],
      charts: [chart('Net sales, lowest first', C.bars(it(t, 'revenue')), undefined, { tall: true }), chart('Are they worth keeping?', C.bubble(t.map((p) => ({ name: p.name, x: p.revenue, y: p.margin, size: p.stockValue })), 'Net sales', 'Margin', 'inr', 'pct', 'inr', 'Stock at cost', { labels: true }), 'Bubble size is stock at cost. Low and left is weakest', { wide: true, tall: true }), chart('Categories', C.rose(byCat(m, t, 'revenue')), 'Net sales'), chart('Change from previous period', C.diverging(t.filter((p) => p.growth != null).map((p) => ({ name: p.name, value: p.growth }))), undefined, { tall: true })],
      columns: [...P, col('revenue', 'Net sales', 'inrFull', true), col('qty', 'Units', 'num', true), col('margin', 'Margin', 'pct'), col('stockValue', 'Stock at cost', 'inrFull', true), col('growth', 'Change', 'pct')], rows: t }
  } },
  { id: 'profitability', title: 'Product profitability report', build(m) {
    const t = sortBy(m.products, 'profit').map((p) => ({ ...p, unit: ratio(p.profit, p.qty), share: p.profit / m.T.gp }))
    return { kpis: [kpi('Gross profit', m.T.gp, 'inr', m.P?.gp), kpi('Most profitable', t[0].name, 'text'), kpi('Profit per unit', m.T.gp / sum(t, 'qty'), 'inrFull')],
      charts: [chart('Profit concentration', C.pareto(it(t.slice(0, 25), 'profit')), 'Top 25 products', wide), chart('Profit by category', C.donut(catItems(m, 'profit'))), chart('Sales and profit', C.bubble(t.map((p) => ({ name: p.name, x: p.revenue, y: p.profit, size: p.qty })), 'Net sales', 'Gross profit', 'inr', 'inr', 'num', 'Units', { labels: true }), 'Bubble size is units', wide), chart('Profit per unit', C.lollipop(it(sortBy(t, 'unit').slice(0, 12), 'unit'), 'inrFull'), '12 highest'), chart('Where profit comes from', C.sunburst(catTree(m, 'profit', 5)), undefined, { tall: true })],
      columns: [...P, col('revenue', 'Net sales', 'inrFull', true), col('costTotal', 'Cost', 'inrFull', true), col('profit', 'Gross profit', 'inrFull', true), col('share', 'Share of profit', 'pct', true), col('unit', 'Profit per unit', 'inrFull')], rows: t }
  } },
  { id: 'margin', title: 'Product margin report', build(m) {
    const t = sortBy(m.products.filter((p) => p.qty > 0), 'margin'), c = sortBy(m.catTotals.filter((x) => x.margin != null), 'margin')
    return { kpis: [kpi('Overall gross margin', m.T.gm, 'pct', m.P?.gm), kpi('Highest margin', t[0].name, 'text', undefined, { note: `${(t[0].margin * 100).toFixed(1)}%` }), kpi('Lowest margin', t.at(-1).name, 'text', undefined, { note: `${(t.at(-1).margin * 100).toFixed(1)}%` })],
      charts: [chart('Margin spread', C.histogram(vals(t, 'margin'), 'pct', 'Products', 10), 'How many products sit at each margin'), chart('Margin range by category', C.boxplot(c.map((x) => ({ name: x.name, values: vals(t.filter((p) => p.cat === x.id), 'margin') })), 'pct'), 'Lowest to highest product', wide), chart('Highest and lowest', C.dumbbell(c.map((x) => { const v = vals(t.filter((p) => p.cat === x.id), 'margin'); return { name: x.name, a: Math.min(...v), b: Math.max(...v) } }), 'Lowest product', 'Highest product', 'pct')), chart('Category margins', C.radar(c.map((x) => ({ name: x.name, max: 0.8 })), [{ name: 'Gross margin', values: vals(c, 'margin'), raw: c.map((x) => `${(x.margin * 100).toFixed(1)}%`) }])), chart('Lowest-margin products', C.bars(it(t.slice(-12).reverse(), 'margin'), 'pct'), 'Review price or recipe cost')],
      columns: [...P, col('price', 'Menu price'), col('unitCost', 'Unit cost'), col('margin', 'Net margin', 'pct'), col('profit', 'Gross profit', 'inrFull', true)], rows: t }
  } },
  { id: 'availability', title: 'Product availability report', build(m) {
    const t = sortBy(m.products, 'available', 1).map((p) => ({ ...p, lost: p.available ? p.revenue / p.available - p.revenue : 0, out: 1 - p.available })), avg = sum(t, 'available') / t.length, cats = m.S.categories
    return { kpis: [kpi('Average availability', avg, 'pct'), kpi('Products under 90%', t.filter((p) => p.available < 0.9).length, 'num'), kpi('Estimated lost sales', sum(t, 'lost'), 'inr', undefined, { note: 'If demand continued while out of stock' })],
      charts: [chart('On the shelf', C.gauge(avg, 'of open hours', { max: 1 })), chart('Least available', C.lollipop(it(t.slice(0, 14), 'available'), 'pct'), 'Share of open hours in stock', { tall: true }), chart('Branch and category', C.heatmap(names(cats), names(m.S.branches), m.S.branches.flatMap((b, y) => cats.map((c, x) => { const g = m.branchProducts.filter((r) => r.b === b.id && r.cat === c.id); return [x, y, sum(g, 'available') / g.length] })), 'pct'), 'Lighter means more gaps', wide), chart('Estimated lost sales', C.columns(it(sortBy(t, 'lost').slice(0, 10), 'lost')), 'Ten largest', wide), chart('How products spread', C.histogram(vals(t, 'available'), 'pct', 'Products', 8))],
      columns: [...P, col('available', 'Available', 'pct'), col('out', 'Out of stock', 'pct'), col('lost', 'Estimated lost sales', 'inrFull', true), col('close', 'Units on hand', 'num')], rows: t }
  } },
  { id: 'contribution', title: 'Product category contribution', build(m) {
    const c = sortBy(m.catTotals, 'revenue').map((x) => ({ ...x, ps: x.profit / m.T.gp, us: x.qty / sum(m.catTotals, 'qty') })), t = trend(m)
    return { kpis: c.slice(0, 4).map((x) => kpi(x.name, x.share, 'pct', undefined, { note: 'of net sales' })),
      charts: [chart('Share of sales and of profit', C.butterfly(names(c), { name: 'Share of sales', data: vals(c, 'share') }, { name: 'Share of profit', data: vals(c, 'ps') }, 'pct'), 'Longer on the right means it earns more than its size', wide), chart('Net sales', C.pie(catItems(m))), chart('Mix over time', C.stackedArea(t.rows.map((r) => r.label), m.S.categories.map((x) => ({ name: x.name, color: x.id, data: t.rows.map((r) => r.cat[x.id] / r.net) })), 'pct'), t.sub, wide), chart('Building up the total', C.waterfall([...c.map((x) => ({ name: x.name, value: x.revenue })), { name: 'Net sales', value: m.T.net, total: true }]), undefined, wide)],
      columns: [txt('name', 'Category'), col('revenue', 'Net sales', 'inrFull', true), col('share', 'Sales share', 'pct', true), col('us', 'Unit share', 'pct', true), col('profit', 'Gross profit', 'inrFull', true), col('ps', 'Profit share', 'pct', true)], rows: c }
  } },
  { id: 'branch-comparison', title: 'Branch-wise product comparison', build(m) {
    const top = sortBy(m.mergeProducts(m.branchProducts), 'revenue').slice(0, 15), bs = m.S.branches, get = (b, p) => m.branchProducts.find((r) => r.b === b && r.p === p)
    const rows = top.map((p) => { const o = { sku: p.sku, name: p.name, total: p.revenue }; bs.forEach((b) => { o[b.id] = get(b.id, p.id).revenue }); const s = sortBy(bs.map((b) => ({ n: b.name, v: o[b.id] })), 'v'); return { ...o, best: s[0].n, a: s.at(-1).v, b: s[0].v } })
    return { note: compareNote(m), kpis: [kpi('Products compared', 15, 'num', undefined, { note: 'Top sellers across all branches' }), kpi('Widest gap', sortBy(rows.map((r) => ({ ...r, g: r.b - r.a })), 'g')[0].name, 'text')],
      charts: [chart('Product by branch', C.heatmap(names(bs), names(top), top.flatMap((p, y) => bs.map((b, x) => [x, y, get(b.id, p.id).revenue]))), 'Net sales', { wide: true, tall: true }), chart('Weakest to strongest branch', C.dumbbell(rows.map((r) => ({ name: r.name, a: r.a, b: r.b })), 'Lowest branch', 'Highest branch'), undefined, { tall: true }), chart('Top 5 products', C.grouped(names(bs), top.slice(0, 5).map((p, i) => ({ name: p.name, color: i, data: bs.map((b) => get(b.id, p.id).revenue) }))), 'Net sales', wide), chart('Product to branch', C.chord(top.slice(0, 6).flatMap((p) => bs.map((b) => [b.name, p.name, get(b.id, p.id).revenue])), 'inr', Object.fromEntries(top.slice(0, 6).map((p, i) => [p.name, i]))), 'Top 6 products', { tall: true })],
      columns: [txt('name', 'Product'), ...bs.map((b) => col(b.id, b.name, 'inrFull', true)), col('total', 'Total', 'inrFull', true), txt('best', 'Best branch')], rows }
  } },
]
