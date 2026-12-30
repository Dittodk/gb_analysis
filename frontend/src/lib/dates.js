// Dates travel as 'YYYY-MM-DD' strings; day arithmetic uses UTC so it never shifts with time zones.
const DAY = 86400000
export const toNum = (s) => Math.round(Date.parse(s + 'T00:00:00Z') / DAY)
export const toStr = (n) => new Date(n * DAY).toISOString().slice(0, 10)
export const addDays = (s, n) => toStr(toNum(s) + n)
export const dayOfWeek = (n) => (((n + 3) % 7) + 7) % 7 // 0 = Monday
export const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const fmtDay = (s) => `${+s.slice(8, 10)} ${MON[+s.slice(5, 7) - 1]}`
export const fmtDate = (s) => `${fmtDay(s)} ${s.slice(0, 4)}`
export const fmtMonth = (k) => `${MON[+k.slice(5, 7) - 1]} ${k.slice(2, 4)}`
export const daysInMonth = (k) => new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7), 0)).getUTCDate()
export const addMonths = (k, n) => {
  const d = new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1 + n, 1))
  return d.toISOString().slice(0, 7)
}
export const fyStartYear = (s) => (+s.slice(5, 7) >= 4 ? +s.slice(0, 4) : +s.slice(0, 4) - 1)
export const fyLabel = (y) => `FY ${y}-${String(y + 1).slice(2)}`
export const localToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const PERIODS = [
  ['yesterday', 'Yesterday'], ['7d', 'Last 7 days'], ['30d', 'Last 30 days'], ['month', 'This month'],
  ['90d', 'Last 90 days'], ['fy', 'This financial year'], ['12m', 'Last 12 months'], ['custom', 'Custom dates'],
]
export function resolvePeriod(period, asOf, from, to, dataStart) {
  const back = (n) => ({ from: addDays(asOf, -(n - 1)), to: asOf })
  switch (period) {
    case 'yesterday': return back(1)
    case '7d': return back(7)
    case 'month': return { from: asOf.slice(0, 8) + '01', to: asOf }
    case '90d': return back(90)
    case 'fy': return { from: `${fyStartYear(asOf)}-04-01`, to: asOf }
    case '12m': return back(365)
    case 'custom': {
      const ok = (s) => /^\d{4}-\d\d-\d\d$/.test(s || '') && !Number.isNaN(Date.parse(s))
      const clamp = (s) => (s > asOf ? asOf : s < dataStart ? dataStart : s)
      const a = clamp(ok(from) ? from : addDays(asOf, -29)), b = clamp(ok(to) ? to : asOf)
      return a <= b ? { from: a, to: b } : { from: b, to: a }
    }
    default: return back(30)
  }
}
