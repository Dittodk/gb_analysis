const n0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
const n1 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 })
const bad = (v) => v == null || !Number.isFinite(v)
export const inr = (v) => {
  if (bad(v)) return '–'
  const a = Math.abs(v), s = v < 0 ? '−' : ''
  if (a >= 1e7) return `${s}₹${(a / 1e7).toFixed(2)} Cr`
  if (a >= 1e5) return `${s}₹${(a / 1e5).toFixed(2)} L`
  return `${s}₹${n0.format(a)}`
}
export const inrAxis = (v) => {
  const a = Math.abs(v), s = v < 0 ? '−' : ''
  if (a >= 1e7) return `${s}₹${+(a / 1e7).toFixed(1)}Cr`
  if (a >= 1e5) return `${s}₹${+(a / 1e5).toFixed(1)}L`
  if (a >= 1e3) return `${s}₹${+(a / 1e3).toFixed(1)}k`
  return `${s}₹${+a.toFixed(0)}`
}
export const inrFull = (v) => (bad(v) ? '–' : `${v < 0 ? '−' : ''}₹${n0.format(Math.abs(v))}`)
export const num = (v) => (bad(v) ? '–' : n0.format(v))
export const num1 = (v) => (bad(v) ? '–' : n1.format(v))
export const pct = (v) => (bad(v) ? '–' : `${v < 0 ? '−' : ''}${Math.abs(v * 100).toFixed(1)}%`)
export const FMT = { inr, inrFull, num, num1, pct, days: (v) => (bad(v) ? '–' : `${n0.format(v)} d`), text: (v) => (v ?? '–') }
export const AXIS = { ...FMT, inr: inrAxis, inrFull: inrAxis, pct: (v) => `${+(v * 100).toFixed(1)}%` }
