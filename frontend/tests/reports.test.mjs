import test from 'node:test'
import assert from 'node:assert/strict'
import * as echarts from 'echarts'
import { mockSnapshot, mockMeta } from '../src/data/mock.js'
import { createModel, sum } from '../src/lib/model.js'
import { THEMES } from '../src/lib/charts.js'
import { GROUPS, MODULES } from '../src/reports/index.js'
import { addDays } from '../src/lib/dates.js'

const all = [...Object.values(MODULES).map((r) => ['module', r]), ...GROUPS.flatMap((g) => g.reports.map((r) => [g.id, r]))]
const { asOf, dataStart } = mockMeta()
const bad = (v) => typeof v === 'number' && !Number.isFinite(v)
const walk = (o, path = '') => { if (bad(o)) return path; if (o && typeof o === 'object') for (const k in o) { const r = walk(o[k], `${path}.${k}`); if (r) return r } return null }

test('every requested report exists', () => assert.deepEqual(GROUPS.map((g) => g.reports.length), [12, 8, 6, 6, 15, 11, 18]))

for (const [name, from, to] of [['1 day', asOf, asOf], ['30 days', addDays(asOf, -29), asOf], ['12 months', addDays(asOf, -364), asOf], ['earliest days', dataStart, addDays(dataStart, 6)]]) {
  const S = mockSnapshot({ from, to })
  for (const branch of ['all', 'khb-road']) {
    test(`all pages build and draw: ${name}, ${branch}`, () => {
      const m = createModel(S, branch), errors = []
      for (const [g, r] of all) {
        try {
          const v = r.build(m)
          const charts = v.charts.filter(Boolean)
          v.kpis.forEach((k) => { if (Number.isNaN(k.value) || k.value === undefined) errors.push(`${g}/${r.id} kpi ${k.label}`) })
          v.rows.forEach((row) => v.columns.forEach((c) => { if (!(c.key in row) || Number.isNaN(row[c.key])) errors.push(`${g}/${r.id} column ${c.key}`) }))
          for (const c of charts) {
            const opt = c.option(THEMES.light), w = walk(opt.series)
            if (w) errors.push(`${g}/${r.id} "${c.title}" bad number at ${w}`)
            if (name !== '12 months') { const e = echarts.init(null, null, { renderer: 'svg', ssr: true, width: 600, height: 320 }); e.setOption({ ...opt, animation: false }); if (e.renderToSVGString().includes('NaN')) errors.push(`${g}/${r.id} "${c.title}" draws NaN`); e.dispose() }
          }
        } catch (e) { errors.push(`${g}/${r.id}: ${e.message} ${e.stack.split('\n')[1]}`) }
      }
      assert.deepEqual([...new Set(errors)], [])
    })
  }
}
test('trial balance and balance sheet balance', () => {
  const m = createModel(mockSnapshot({ from: addDays(asOf, -29), to: asOf }), 'all'), fin = GROUPS.find((g) => g.id === 'finance').reports
  const tb = fin.find((r) => r.id === 'trial-balance').build(m).rows, bs = fin.find((r) => r.id === 'balance-sheet').build(m).rows.filter((r) => r.strong)
  assert.ok(Math.abs(sum(tb, 'dr') - sum(tb, 'cr')) < 100); assert.ok(Math.abs(bs[0].value - bs[1].value) < 100)
})
