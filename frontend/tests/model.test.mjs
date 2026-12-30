import test from 'node:test'
import assert from 'node:assert/strict'
import { mockSnapshot, mockMeta } from '../src/data/mock.js'
import { createModel, sum } from '../src/lib/model.js'
import { addDays } from '../src/lib/dates.js'

const { asOf } = mockMeta()
const near = (a, b, what, tol = 5) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`)

for (const days of [1, 30, 365]) {
  const S = mockSnapshot({ from: addDays(asOf, 1 - days), to: asOf })
  for (const branch of ['all', 'tc-palya']) {
    test(`${days} days, ${branch}: figures reconcile`, () => {
      const m = createModel(S, branch), { T, books: b } = m
      near(T.gross - T.disc - T.refund, T.net, 'net sales', 10)
      near(sum(m.products, 'revenue'), T.net, 'products = sales', T.net * 1e-5)
      near(sum(m.hours, 'net'), T.net, 'hours = sales')
      near(sum(m.cashiers, 'net'), T.net, 'cashiers = sales')
      near(sum(T.pay, (v) => v), T.net + T.gstOut, 'payments = sales + GST', 10)
      near(T.stockOpen + T.produced - T.cogs - T.waste - T.shrink - T.compCost, T.stockClose, 'stock roll-forward', 30)
      near(sum(m.products, 'stockValue'), T.stockClose, 'product stock = closing stock')
      const assets = b.fixedAssets + T.stockClose + b.debtors + b.cashClose
      const liabilities = b.capitalOpen + T.np - T.draw + b.loans + b.creditors
      near(assets, liabilities, 'balance sheet', 40)
      assert.ok(m.products.every((p) => p.produced >= -0.01), 'no negative production')
      assert.ok(T.np > -T.net && T.conv > 0.3 && T.conv < 1)
      if (branch === 'all') near(sum(m.branches, 'net'), T.net, 'branches = sales')
    })
  }
}
