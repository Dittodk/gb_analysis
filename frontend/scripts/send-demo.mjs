// Sends the dummy data to a local Laravel API through the real signed webhooks.
// Usage: node scripts/send-demo.mjs [days=60]   (API on http://127.0.0.1:8000, queue worker running)
import { createHmac } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mockMeta, mockSnapshot } from '../src/data/mock.js'
import { addDays } from '../src/lib/dates.js'

const API = 'http://127.0.0.1:8000', days = Number(process.argv[2] || 60), run = Date.now()
const env = Object.fromEntries(readFileSync(new URL('../../backend/.env', import.meta.url), 'utf8').split(/\r?\n/).map((l) => l.match(/^(\w+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2]]))
let count = 0

async function send(source, type, rows) {
  for (let i = 0; i < rows.length; i += 1000) {
    const body = JSON.stringify({ event_id: `demo-${run}-${++count}`, type, data: rows.slice(i, i + 1000) }), time = Math.floor(Date.now() / 1000)
    const signature = createHmac('sha256', env[`WEBHOOK_SECRET_${source.toUpperCase()}`]).update(`${time}.${body}`).digest('hex')
    const res = await fetch(`${API}/api/v1/webhooks/${source}`, { method: 'POST', body, headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Timestamp': String(time), 'X-Signature': signature } })
    if (res.status !== 202) throw new Error(`${type}: ${res.status} ${(await res.text()).slice(0, 300)}`)
  }
}

const { asOf } = mockMeta(), from = addDays(asOf, 1 - days)
const S = mockSnapshot({ from, to: asOf }), named = (names, values) => Object.fromEntries(names.map((n, i) => [n, values[i]]))
const cats = S.categories.map((c) => c.name)

await send('pos', 'daily.closed', S.daily.map((r) => ({
  branch_id: r.b, date: r.date, gross: r.gross, disc: r.disc, refund: r.refund, comp: r.comp, net: r.net, bills: r.bills, visitors: r.visitors, cogs: r.cogs, waste: r.waste, shrink: r.shrink,
  comp_cost: r.compCost, stock_open: r.stockOpen, produced: r.produced, stock_close: r.stockClose, gst_out: r.gstOut, gst_in: r.gstIn, draw: r.draw,
  categories: named(cats, r.cat), payments: named(S.paymentModes, r.pay), expenses: named(S.expenseHeads, r.exp),
})))
await send('tally', 'tally.sales', S.daily.map((r) => ({ branch_id: r.b, date: r.date, net: r.tally })))
await send('tally', 'vouchers.posted', S.vouchers.map(({ b, ...v }) => ({ ...v, branch_id: b })))
await send('tally', 'parties.updated', S.parties.map((p) => ({ kind: p.kind, name: p.name, branch_id: p.b, age_30: p.age[0], age_60: p.age[1], age_90: p.age[2], age_over: p.age[3] })))
await send('stock', 'stock.audited', S.audits.map((a) => ({ branch_id: a.b, date: a.date, category_id: a.cat + 1, system: a.system, physical: a.physical, auditor: a.auditor })))

const products = [], hours = [], cashiers = [], reasons = []
for (let date = from; date <= asOf; date = addDays(date, 1)) {
  const D = mockSnapshot({ from: date, to: date })
  D.productSales.forEach((r) => products.push({ branch_id: r.b, product_id: r.p + 1, date, qty: r.qty, revenue: r.revenue, cost: r.cost, waste: r.waste, shrink: r.shrink, comp: r.comp, open: r.open, produced: r.produced, close: r.close, available: r.available }))
  D.hourly.filter((r) => r.net > 0).forEach((r) => hours.push({ branch_id: r.b, date, hour: r.h, net: r.net, bills: r.bills, visitors: r.visitors }))
  D.cashiers.forEach(({ b, id, ...c }) => cashiers.push({ ...c, branch_id: b, employee_id: id, date }))
  D.reasons.forEach(({ b, ...r }) => reasons.push({ ...r, branch_id: b, date }))
}
await send('pos', 'products.daily', products)
await send('footfall', 'hours.daily', hours)
await send('pos', 'cashiers.daily', cashiers)
await send('pos', 'reasons.daily', reasons)
console.log(`Sent ${count} webhooks covering ${days} days of detail and ${S.daily.length / S.branches.length} days of totals.`)
