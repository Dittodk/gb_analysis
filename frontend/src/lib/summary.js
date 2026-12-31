// Answers for the summary chat. They read every branch, whatever branch or period the page shows.
import { sum, ratio, growth, sortBy } from './model.js'
import { addDays, fmtDay, fmtDate, localToday } from './dates.js'
import { num, pct } from './format.js'

const f2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const rs = (v) => (v == null ? 'Not in yet' : `${v < 0 ? '−' : ''}₹${f2.format(Math.abs(v))}`)
const signed = (v) => (v == null ? '–' : `${v > 0 ? '+' : ''}${pct(v)}`)

export const QUESTIONS = [
  ['sales', 'What is today’s sales summary?'],
  ['compare', 'Compare with yesterday’s sales'],
  ['footfall', 'What is today’s footfall summary?'],
]

/** Returns { note, text, head, rows: [{ name, cells, dir }] } */
export function answer(id, S, today = localToday()) {
  const day = S.asOf, before = addDays(day, -1), isToday = day === today
  const on = (date) => new Map(S.daily.filter((r) => r.date === date).map((r) => [r.b, r]))
  const cur = on(day), old = on(before)
  const list = S.branches.map((b) => ({ name: b.name, now: cur.get(b.id), was: old.get(b.id) }))
  const got = list.filter((x) => x.now)
  const note = isToday ? null : `Today’s figures are not in yet. These are for the latest day, ${fmtDate(day)}.`
  const lead = isToday ? 'Today’s' : `${fmtDay(day)}`

  if (id === 'sales') return {
    note, text: `${lead} total sale is ${rs(sum(got, (x) => x.now.net))}. Branch-wise:`, head: ['Branch', 'Sales'],
    rows: sortBy(list.map((x) => ({ name: x.name, v: x.now?.net })), 'v').map((x) => ({ name: x.name, cells: [rs(x.v)] })),
  }
  if (id === 'footfall') {
    const v = sum(got, (x) => x.now.visitors), b = sum(got, (x) => x.now.bills)
    return {
      note, text: `${lead} total footfall is ${num(v)} visitors. ${num(b)} bills were made, so ${pct(ratio(b, v))} of visitors bought. Branch-wise:`, head: ['Branch', 'Visitors', 'Bills', 'Bought'],
      rows: sortBy(list.map((x) => ({ name: x.name, v: x.now?.visitors, b: x.now?.bills })), 'v').map((x) => ({ name: x.name, cells: x.v == null ? ['Not in yet', '–', '–'] : [num(x.v), num(x.b), pct(ratio(x.b, x.v))] })),
    }
  }
  // Only branches with both days count towards the total, so a late branch does not look like a fall
  const both = list.filter((x) => x.now && x.was), a = sum(both, (x) => x.now.net), z = sum(both, (x) => x.was.net), g = growth(a, z)
  const names = isToday ? ['Today', 'Yesterday'] : [fmtDay(day), fmtDay(before)]
  const late = list.length - both.length
  return {
    note,
    text: !both.length ? `There are no sales for ${fmtDate(before)} to compare with.`
      : `${lead} total sale is ${rs(a)}, against ${rs(z)} ${isToday ? 'yesterday' : `on ${fmtDay(before)}`}. ${Math.abs(a - z) < 0.005 ? 'That is level.' : `That is ${a > z ? 'up' : 'down'} by ${rs(Math.abs(a - z))}${g == null ? '' : ` (${pct(Math.abs(g))})`}.`}${late ? ` ${late} ${late === 1 ? 'branch is' : 'branches are'} left out of the total because a day is missing.` : ''} Branch-wise:`,
    head: ['Branch', ...names, 'Change'],
    rows: !both.length ? [] : sortBy(list.map((x) => ({ ...x, v: x.now?.net })), 'v').map((x) => { const c = x.now && x.was ? growth(x.now.net, x.was.net) : null; return { name: x.name, cells: [rs(x.now?.net), rs(x.was?.net), signed(c)], dir: Math.sign(c || 0) } }),
  }
}
