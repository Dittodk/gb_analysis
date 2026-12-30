// Dummy data source. Everything is derived from one set of daily product quantities, so
// sales, stock, P&L, trial balance and balance sheet all agree with each other.
// Returns exactly the JSON shape the Laravel endpoint GET /api/v1/snapshot returns.
import { BRANCHES, CATEGORIES, PRODUCTS, PAYMENT_MODES, EXPENSE_HEADS, REASONS } from './masters.js'
import { toNum, toStr, dayOfWeek, addMonths, addDays, daysInMonth, localToday } from '../lib/dates.js'

const NB = BRANCHES.length, NP = PRODUCTS.length
const rnd = (a, b = 0, c = 0, d = 0) => {
  let h = Math.imul(a + 0x9e37, 0x85ebca6b) ^ Math.imul(b + 0x7f4a, 0xc2b2ae35) ^ Math.imul(c + 0x3c6e, 0x27d4eb2f) ^ Math.imul(d + 0x51ed, 0x165667b1)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}
const MONTH_F = [0.97, 0.95, 0.96, 0.93, 0.92, 0.95, 0.96, 1.03, 1.05, 1.13, 1.09, 1.2]
const DOW_F = [0.9, 0.88, 0.92, 0.95, 1.05, 1.2, 1.24]
export const HOURS = Array.from({ length: 16 }, (_, i) => i + 7)
const HOUR_SALES = [3, 6, 8, 6, 5, 5, 6, 4, 4, 8, 12, 13, 10, 7, 4, 2]
const HOUR_VISIT = [3, 5, 7, 6, 6, 6, 6, 4, 5, 9, 13, 14, 10, 7, 4, 2]

const affinity = (b, p) => (rnd(b, p, 11) < 0.07 ? 0.14 : 0.72 + 0.56 * rnd(b, p, 12))
// Some party-supply items have stopped selling at some branches
const deadDays = (b, p) => (PRODUCTS[p].cat === 7 && rnd(b, p, 13) < 0.3 ? 35 + Math.floor(rnd(b, p, 14) * 120) : 0)
const wasteRate = (b, p, d) => CATEGORIES[PRODUCTS[p].cat].waste * BRANCHES[b].waste * (0.5 + rnd(b, p, d, 3))
const shrinkRate = (b, d) => 0.007 * (0.6 + 0.8 * rnd(b, d, 21)) * (b === 7 ? 2.2 : b === 4 ? 1.5 : 1)
const COMP_RATE = 0.006

function level(b, p, d) { // closing units on day number d
  const pr = PRODUCTS[p], cover = CATEGORIES[pr.cat].cover
  const wave = pr.cat === 7 ? 1 : 1 + 0.12 * Math.sin(d / 9 + rnd(b, p, 15) * 6)
  return pr.base * BRANCHES[b].scale * cover * wave * (0.8 + 0.4 * rnd(b, p, 16))
}

let cache
function core() {
  const asOf = addDays(localToday(), -1)
  if (cache?.asOf === asOf) return cache
  const start = toNum(addMonths(asOf.slice(0, 7), -30) + '-01'), end = toNum(asOf), ND = end - start + 1
  const qty = new Float32Array(NB * ND * NP), ratio = new Float32Array(NB * ND), daily = []
  const aff = BRANCHES.map((_, b) => PRODUCTS.map((_, p) => affinity(b, p)))
  const dead = BRANCHES.map((_, b) => PRODUCTS.map((_, p) => deadDays(b, p)))
  for (let di = 0; di < ND; di++) {
    const d = start + di, date = toStr(d), m = +date.slice(5, 7) - 1, dow = dayOfWeek(d), dim = daysInMonth(date)
    for (let b = 0; b < NB; b++) {
      const br = BRANCHES[b]
      const f = br.scale * MONTH_F[m] * DOW_F[dow] * (1 + br.growth) ** ((d - end) / 365) * (0.9 + 0.2 * rnd(b, d, 1))
      const catGross = CATEGORIES.map(() => 0)
      let gross = 0, cogs = 0, waste = 0, shrink = 0, compCost = 0, comp = 0, stockOpen = 0, stockClose = 0
      for (let p = 0; p < NP; p++) {
        const pr = PRODUCTS[p]
        const seasonal = pr.name === 'Plum Cake' ? (m === 11 ? 1.9 : m === 10 ? 1.2 : 0.8) : pr.name === 'Festive Tin' ? (m === 9 || m === 10 ? 1.6 : 0.9) : 1
        let q = dead[b][p] && d > end - dead[b][p] ? 0 : Math.max(0, Math.round(pr.base * f * aff[b][p] * seasonal * (0.8 + 0.4 * rnd(b, d, p, 2)) + rnd(b, d, p, 4) - 0.5))
        qty[(b * ND + di) * NP + p] = q
        const v = q * pr.price
        gross += v; catGross[pr.cat] += v; cogs += q * pr.cost
        waste += q * wasteRate(b, p, d) * pr.cost; shrink += q * shrinkRate(b, d) * pr.cost
        compCost += q * COMP_RATE * pr.cost; comp += q * COMP_RATE * pr.price
        stockOpen += level(b, p, d - 1) * pr.cost; stockClose += level(b, p, d) * pr.cost
      }
      const disc = gross * (0.024 + 0.03 * rnd(b, d, 5) + (m === 9 || m === 11 ? 0.012 : 0) + (b === 5 ? 0.014 : 0))
      const refund = gross * 0.009 * (0.3 + 1.4 * rnd(b, d, 6)) * (b === 7 ? 1.8 : 1)
      const net = gross - disc - refund
      ratio[b * ND + di] = gross ? net / gross : 0
      const cat = catGross.map((v) => v * (net / gross))
      const gstOut = cat.reduce((s, v, i) => s + v * CATEGORIES[i].gst, 0)
      const bills = Math.round(net / (150 + 26 * rnd(b, 31) + 14 * rnd(b, d, 7)))
      const visitors = Math.round(bills / (br.conv * (0.93 + 0.14 * rnd(b, d, 8))))
      const upi = 0.44 + 0.06 * rnd(b, 32) + 0.05 * (di / ND) + 0.03 * rnd(b, d, 9), online = 0.09 + 0.08 * rnd(b, 33) + 0.02 * rnd(b, d, 10), card = 0.1 + 0.04 * rnd(b, 34)
      const pay = [upi, 1 - upi - online - card, card, online].map((s) => s * (net + gstOut))
      const produced = cogs + waste + shrink + compCost + stockClose - stockOpen
      const exp = [br.staff * 17200 / dim, br.rent / dim, 62000 * br.scale * (0.9 + 0.2 * rnd(b, m, 35)) / dim, net * 0.022, pay[3] * 0.2,
        net * (0.008 + (m === 9 || m === 11 ? 0.008 : 0)), 19000 * (0.4 + 1.2 * rnd(b, m, 36)) / dim, 13000 / dim]
      const miss = rnd(b, d, 41) // a few days do not match in Tally
      const tally = miss < 0.018 ? 0 : miss < 0.05 ? net - Math.round(net * (0.01 + 0.05 * rnd(b, d, 42))) : miss < 0.06 ? net + Math.round(400 + 2600 * rnd(b, d, 43)) : net
      const row = { date, b: br.id, gross, disc, refund, comp, net, bills, visitors, cogs, waste, shrink, compCost, stockOpen, produced, stockClose, gstOut, gstIn: produced * 0.035, draw: net * 0.09, tally }
      for (const k in row) if (typeof row[k] === 'number') row[k] = Math.round(row[k] * 100) / 100
      daily.push({ ...row, cat, pay, exp })
    }
  }
  const targets = {}
  for (const r of daily) { const k = `${r.b}|${r.date.slice(0, 7)}`; (targets[k] ??= [0, 0]); targets[k][0] += r.net; targets[k][1]++ }
  for (const k in targets) {
    const [b, mth] = k.split('|'), [sum, n] = targets[k]
    targets[k] = Math.round((sum / n) * daysInMonth(mth) * (0.93 + 0.17 * rnd(BRANCHES.findIndex((x) => x.id === b), toNum(mth + '-01'), 51)) / 10000) * 10000
  }
  return (cache = { asOf, start, end, ND, qty, ratio, daily, targets })
}

const FIRST = ['Ravi', 'Lakshmi', 'Suresh', 'Anitha', 'Manjunath', 'Fathima', 'Prakash', 'Deepa', 'Kiran', 'Shalini', 'Naveen', 'Roopa', 'Imran', 'Kavya', 'Joseph', 'Meena', 'Arun', 'Divya', 'Mahesh', 'Pooja', 'Santosh', 'Rekha', 'Vinod', 'Asha', 'Harish', 'Sunitha', 'Ganesh']
const INIT = ['K', 'M', 'R', 'S', 'N', 'B', 'G']
const SUPPLIERS = ['Sri Flour Mills', 'Nandi Dairy Supplies', 'Cauvery Sugar Traders', 'Golden Butter Co', 'City Packaging', 'Fresh Eggs Depot', 'Deccan Dry Fruits']
const CUSTOMERS = ['Green Park School', 'Lotus Tech Canteen', 'Sunrise Hostel', 'Royal Caterers', 'Metro Hospital Cafeteria', 'Blue Bell Events', 'Corner Café']

export function mockSnapshot({ from, to }) {
  const c = core(), a = toNum(from), z = toNum(to), len = z - a + 1
  const productSales = [], hourly = [], cashiers = [], reasons = [], audits = [], parties = [], vouchers = []
  const inRange = c.daily.filter((r) => r.date >= from && r.date <= to)

  for (let b = 0; b < NB; b++) {
    const id = BRANCHES[b].id
    for (let p = 0; p < NP; p++) {
      const pr = PRODUCTS[p]
      const o = { b: id, p, qty: 0, revenue: 0, cost: 0, waste: 0, shrink: 0, comp: 0, prevQty: 0, prevRevenue: 0 }
      for (let d = a - len; d <= z; d++) {
        const di = d - c.start; if (di < 0) continue
        const q = c.qty[(b * c.ND + di) * NP + p], rev = q * pr.price * c.ratio[b * c.ND + di]
        if (d < a) { o.prevQty += q; o.prevRevenue += rev } else {
          o.qty += q; o.revenue += rev; o.cost += q * pr.cost
          o.waste += q * wasteRate(b, p, d); o.shrink += q * shrinkRate(b, d); o.comp += q * COMP_RATE
        }
      }
      o.open = level(b, p, a - 1); o.close = level(b, p, z)
      o.produced = o.qty + o.waste + o.shrink + o.comp + o.close - o.open
      let last = z; while (last >= c.start && !c.qty[(b * c.ND + last - c.start) * NP + p]) last--
      o.idleDays = z - last
      const slow = affinity(b, p) < 0.2
      o.available = (slow ? 0.72 : 0.88) + 0.115 * rnd(b, p, 61)
      productSales.push(o)
    }
    const rows = inRange.filter((r) => r.b === id)
    const grid = Array.from({ length: 7 }, () => ({ net: 0, bills: 0, visitors: 0 }))
    for (const r of rows) { const g = grid[dayOfWeek(toNum(r.date))]; g.net += r.net; g.bills += r.bills; g.visitors += r.visitors }
    for (let w = 0; w < 7; w++) {
      const mk = (base, s) => { const v = base.map((x, i) => x * (0.8 + 0.4 * rnd(b, w, i, s)) * (w > 4 && i > 3 && i < 9 ? 1.35 : 1)); const t = v.reduce((x, y) => x + y); return v.map((x) => x / t) }
      const sales = mk(HOUR_SALES, 71), visits = mk(HOUR_VISIT, 72)
      const raw = sales.map((v, i) => v * (i < 4 ? 1.15 : i > 8 && i < 13 ? 0.9 : 1) * (0.93 + 0.14 * rnd(b, w, i, 73))), rs = raw.reduce((x, y) => x + y), bills = raw.map((v) => grid[w].bills * v / rs)
      HOURS.forEach((h, i) => hourly.push({ b: id, w, h, net: grid[w].net * sales[i], bills: bills[i], visitors: Math.max(grid[w].visitors * visits[i], bills[i] * 1.05) }))
    }
    const t = (k) => rows.reduce((s, r) => s + r[k], 0)
    const shares = [0, 1, 2].map((i) => 0.75 + 0.5 * rnd(b, i, 81)), ss = shares.reduce((x, y) => x + y)
    const dsh = [0, 1, 2].map((i) => shares[i] * (0.6 + 0.8 * rnd(b, i, 82))), ds = dsh.reduce((x, y) => x + y)
    const bsh = [0, 1, 2].map((i) => shares[i] * (0.9 + 0.2 * rnd(b, i, 83))), bs = bsh.reduce((x, y) => x + y)
    shares.forEach((s, i) => cashiers.push({ id: `E${b + 1}0${i + 1}`, name: `${FIRST[b * 3 + i]} ${INIT[(b + i * 2) % 7]}`, b: id, shift: ['Morning', 'Evening', 'Full day'][i], net: t('net') * s / ss, bills: t('bills') * bsh[i] / bs, disc: t('disc') * dsh[i] / ds, refund: t('refund') * dsh[i] / ds }))
    for (const [kind, field, n] of [['discount', 'disc', 91], ['complimentary', 'comp', 92], ['refund', 'refund', 93]]) {
      const w = REASONS[kind].map((_, i) => (REASONS[kind].length - i) * (0.6 + 0.8 * rnd(b, i, n))), ws = w.reduce((x, y) => x + y)
      REASONS[kind].forEach((reason, i) => reasons.push({ b: id, kind, reason, amount: t(field) * w[i] / ws }))
    }
    // Weekly audits: the count is short by that week's shrinkage
    for (let i = 0; i < rows.length; i += 7) {
      const wk = rows.slice(i, i + 7), lastRow = wk[wk.length - 1], lost = wk.reduce((s, r) => s + r.shrink, 0)
      const w = CATEGORIES.map((_, k) => (0.5 + rnd(b, toNum(lastRow.date), k, 94)) * [1, 2, 1.4, 1.2, 1, 0.8, 0.5, 0.3][k]), ws = w.reduce((x, y) => x + y)
      CATEGORIES.forEach((cat) => {
        const system = PRODUCTS.filter((p) => p.cat === cat.id).reduce((s, p) => s + level(b, p.id, toNum(lastRow.date)) * p.cost, 0) + wk.reduce((s, r) => s + r.cat[cat.id] * 0.45, 0) / wk.length
        const variance = -Math.min(system * 0.6, lost * w[cat.id] / ws)
        audits.push({ date: lastRow.date, b: id, cat: cat.id, system, physical: system + variance, variance, auditor: ['Internal audit', 'Branch manager'][i / 7 % 2] })
      })
    }
    CUSTOMERS.forEach((name, i) => { if (rnd(b, i, 95) < 0.45) parties.push(party('debtor', name, b, i, 26000)) })
    SUPPLIERS.forEach((name, i) => { if (rnd(b, i, 96) < 0.7) parties.push(party('creditor', name, b, i + 20, 48000)) })
    rows.forEach((r, i) => {
      const n = toNum(r.date), v = (type, partyName, ledger, amount) => vouchers.push({ no: `${type.slice(0, 2).toUpperCase()}/${b + 1}/${n - 19000}`, date: r.date, b: id, type, party: partyName, ledger, amount })
      if (r.tally) v('Sales', 'Counter sales', 'Sales A/c', r.tally)
      if (i % 3 === 0) v('Purchase', SUPPLIERS[n % 7], 'Raw material purchases', rows.slice(i, i + 3).reduce((s, x) => s + x.produced, 0))
      if (i % 7 === 0) {
        const wk = rows.slice(i, i + 7), h = (n / 7 | 0) % 8
        v('Payment', EXPENSE_HEADS[h], EXPENSE_HEADS[h], wk.reduce((s, x) => s + x.exp[h], 0))
        v('Contra', 'Cash deposited to bank', 'Bank A/c', wk.reduce((s, x) => s + x.pay[1], 0) * 0.85)
        v('Receipt', CUSTOMERS[n % 7], 'Sundry debtors', 9000 + 22000 * rnd(b, n, 97))
        v('Journal', 'Wastage written off', 'Stock wastage', wk.reduce((s, x) => s + x.waste, 0))
      }
    })
  }
  return {
    source: 'dummy', asOf: c.asOf, dataStart: toStr(c.start), from, to,
    branches: BRANCHES.map((b, i) => ({ id: b.id, name: b.name, employees: b.staff, fixedAssets: 1800000 + 900000 * b.scale, loans: 400000 + 500000 * rnd(i, 98), openingCash: 350000 * b.scale })),
    categories: CATEGORIES.map(({ id, name, gst }) => ({ id, name, gst })),
    products: PRODUCTS.map(({ base, ...p }) => p),
    paymentModes: PAYMENT_MODES, expenseHeads: EXPENSE_HEADS,
    daily: c.daily, targets: c.targets, productSales, hourly, cashiers, reasons, audits, parties, vouchers,
  }
}

function party(kind, name, b, i, size) {
  const age = [0.55, 0.25, 0.13, rnd(b, i, 99) < 0.35 ? 0.3 : 0.03].map((s, k) => Math.round(size * (0.5 + rnd(b, i, 100)) * s * (0.6 + 0.8 * rnd(b, i, k, 101))))
  return { kind, name, b: BRANCHES[b].id, age, total: age.reduce((x, y) => x + y) }
}
export const mockMeta = () => { const c = core(); return { asOf: c.asOf, dataStart: toStr(c.start) } }
