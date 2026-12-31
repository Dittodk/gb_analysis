import test from 'node:test'
import assert from 'node:assert/strict'
import { mockSnapshot, mockMeta } from '../src/data/mock.js'
import { QUESTIONS, answer } from '../src/lib/summary.js'
import { addDays } from '../src/lib/dates.js'

const row = (b, date, net, visitors = 10, bills = 5) => ({ b, date, net, visitors, bills })
const S = { asOf: '2026-12-31', branches: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], daily: [row('a', '2026-12-31', 100.5), row('b', '2026-12-31', 300), row('a', '2026-12-30', 50.5), row('b', '2026-12-30', 400)] }

test('sales, comparison and footfall answers are right', () => {
  const s = answer('sales', S, '2026-12-31')
  assert.equal(s.note, null); assert.match(s.text, /^Today’s total sale is ₹400\.50/)
  assert.deepEqual(s.rows.map((r) => [r.name, r.cells[0]]), [['B', '₹300.00'], ['A', '₹100.50']])
  const c = answer('compare', S, '2026-12-31')
  assert.match(c.text, /₹400\.50, against ₹450\.50 yesterday\. That is down by ₹50\.00 \(11\.1%\)/)
  assert.deepEqual(c.rows.map((r) => [r.cells[2], r.dir]), [['−25.0%', -1], ['+99.0%', 1]])
  assert.match(answer('footfall', S, '2026-12-31').text, /20 visitors\. 10 bills were made, so 50\.0%/)
})
test('an older day is never called today', () => {
  for (const [id] of QUESTIONS) { const a = answer(id, S, '2027-01-01'); assert.match(a.note, /not in yet.*31 Dec 2026/); assert.doesNotMatch(a.text + a.head, /today|yesterday/i) }
})
test('a branch with a missing day is shown but kept out of the comparison', () => {
  const late = { ...S, daily: S.daily.filter((r) => !(r.b === 'b' && r.date === S.asOf)) }, a = answer('compare', late, S.asOf)
  assert.match(a.text, /₹100\.50, against ₹50\.50.*1 branch is left out/); assert.equal(a.rows.length, 2)
  assert.deepEqual(answer('compare', { ...S, daily: S.daily.slice(0, 2) }, S.asOf).rows, [])
})
test('all nine branches are listed whatever the page period', () => {
  const { asOf } = mockMeta(), x = mockSnapshot({ from: asOf, to: asOf }), y = mockSnapshot({ from: addDays(asOf, -90), to: addDays(asOf, -60) })
  for (const [id] of QUESTIONS) { assert.equal(answer(id, x).rows.length, 9); assert.deepEqual(answer(id, x), answer(id, y)) }
})
