// Chart builders. Each returns a function (theme) => ECharts option, so one spec works in light and dark.
// Every plot uses a single value axis: two measures with different units get two charts.
import { FMT, AXIS } from './format.js'

export const THEMES = {
  light: {
    s: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
    seq: ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'], ord: ['#0e3d7e', '#1757ac', '#2370cd', '#338ced', '#6aabf1', '#84b9f3'],
    surface: '#ffffff', ink: '#191919', ink2: '#666666', grid: '#e7e7e7', axis: '#c2c2c2', mute: '#c9ced6', track: '#e3eefb', mid: '#efefef', up: '#257de0', down: '#ec4647', good: '#0aac23', warn: '#fbb315', bad: '#dc3c3d',
  },
  dark: {
    s: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
    seq: ['#0e3d7e', '#1757ac', '#2370cd', '#338ced', '#6aabf1', '#9dc8f7', '#cce3fd'], ord: ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac'],
    surface: '#191919', ink: '#efefef', ink2: '#9c9c9c', grid: '#303030', axis: '#474747', mute: '#555b64', track: '#23364d', mid: '#383838', up: '#338ced', down: '#eb6263', good: '#0aac23', warn: '#fbb315', bad: '#dc3c3d',
  },
}
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif'
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const f = (k) => FMT[k] || FMT.num
const af = (k) => AXIS[k] || AXIS.num
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 }
const on = (hex) => (lum(hex) > 0.62 ? '#0b0b0b' : '#ffffff')

const tip = (T, o = {}) => ({ backgroundColor: T.surface, borderColor: T.axis, borderWidth: 1, padding: [8, 12], textStyle: { color: T.ink, fontSize: 12, fontFamily: FONT }, confine: true, ...o })
const base = (T, o) => ({ color: T.s, textStyle: { fontFamily: FONT, color: T.ink2 }, animationDuration: 450, aria: { enabled: true }, ...o, tooltip: tip(T, o.tooltip) })
const legend = (T, show = true, o = {}) => ({ show, type: 'scroll', top: 0, left: 0, icon: 'roundRect', itemWidth: 10, itemHeight: 10, itemGap: 14, textStyle: { color: T.ink2, fontSize: 12 }, pageTextStyle: { color: T.ink2 }, pageIconColor: T.ink2, ...o })
const catAxis = (T, data, o = {}) => ({ type: 'category', data, axisTick: { show: false }, axisLine: { lineStyle: { color: T.axis } }, axisLabel: { color: T.ink2, fontSize: 11, hideOverlap: true }, ...o })
const valAxis = (T, fmt, o = {}) => ({ type: 'value', splitNumber: 4, axisLine: { show: false }, axisTick: { show: false }, splitLine: { lineStyle: { color: T.grid } }, axisLabel: { color: T.ink2, fontSize: 11, formatter: af(fmt), hideOverlap: true }, ...o })
const grid = (leg, o = {}) => ({ left: 4, right: 24, top: leg ? 38 : 14, bottom: 4, containLabel: true, ...o })
const names = (T, data) => catAxis(T, data, { inverse: true, axisLine: { show: false }, axisLabel: { color: T.ink, fontSize: 12, width: 130, overflow: 'truncate' } })
const colorOf = (T, x, i) => (typeof x?.color === 'number' ? T.s[x.color] : x?.color ? T[x.color] : T.s[i % 8])
const gap = (T) => ({ borderColor: T.surface, borderWidth: 2 })
const visual = (T, vals, fmt, o = {}) => ({ min: Math.min(...vals), max: Math.max(...vals, Math.min(...vals) + 1e-9), calculable: false, orient: 'horizontal', left: 'center', bottom: 0, itemWidth: 10, itemHeight: 120, inRange: { color: T.seq }, textStyle: { color: T.ink2, fontSize: 11 }, text: [f(fmt)(Math.max(...vals)), f(fmt)(Math.min(...vals))], ...o })

/* ---------- change over time ---------- */
export const line = (x, series, fmt = 'inr', o = {}) => (T) => base(T, {
  legend: legend(T, series.length > 1), grid: grid(series.length > 1),
  tooltip: { trigger: 'axis', valueFormatter: f(fmt) },
  xAxis: catAxis(T, x, { boundaryGap: false }), yAxis: valAxis(T, fmt, { scale: !!o.scale }),
  series: series.map((s, i) => ({
    name: s.name, type: 'line', data: s.data, step: o.step ? 'middle' : false, smooth: o.smooth ? 0.35 : false, symbol: 'circle', symbolSize: 8, showSymbol: x.length < 14,
    stack: o.stack ? 'a' : undefined, lineStyle: { width: 2, type: s.dashed ? 'dashed' : 'solid', color: colorOf(T, s, i) }, itemStyle: { color: colorOf(T, s, i), borderColor: T.surface, borderWidth: 2 },
    areaStyle: o.area || o.stack ? { color: colorOf(T, s, i), opacity: o.stack ? 0.75 : 0.14 } : undefined,
  })),
})
export const area = (x, series, fmt, o) => line(x, series, fmt, { area: true, smooth: true, ...o })
export const step = (x, series, fmt, o) => line(x, series, fmt, { step: true, ...o })
export const stackedArea = (x, series, fmt, o) => line(x, series, fmt, { stack: true, ...o })
/** rows: [name, value] pairs per x, streamed around a centre line */
export const river = (dates, series, fmt = 'inr') => (T) => base(T, {
  legend: legend(T), color: series.map((s, i) => colorOf(T, s, i)),
  tooltip: { trigger: 'axis', formatter: (ps) => ps.map((p) => `${p.marker} ${esc(p.data[2])}: <b>${f(fmt)(p.data[1])}</b>`).join('<br>') },
  singleAxis: { type: 'time', top: 44, bottom: 24, left: 10, right: 20, axisLine: { lineStyle: { color: T.axis } }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { color: T.ink2, fontSize: 11, hideOverlap: true } },
  series: [{ type: 'themeRiver', label: { show: false }, itemStyle: { borderColor: T.surface, borderWidth: 1 }, data: series.flatMap((s) => s.data.map((v, i) => [dates[i], v, s.name])) }],
})
export const calendar = (pairs, fmt = 'inr') => (T) => {
  const rows = pairs.slice(-182), vals = rows.map((p) => p[1])
  return base(T, {
    tooltip: { formatter: (p) => `${p.data[0]}<br><b>${f(fmt)(p.data[1])}</b>` }, visualMap: visual(T, vals, fmt),
    calendar: { range: [rows[0][0], rows[rows.length - 1][0]], top: 26, left: 36, right: 8, bottom: 40, cellSize: ['auto', 'auto'], itemStyle: { color: 'transparent', borderColor: T.surface, borderWidth: 2 }, splitLine: { show: false }, yearLabel: { show: false }, dayLabel: { firstDay: 1, color: T.ink2, fontSize: 11 }, monthLabel: { color: T.ink2, fontSize: 11 } },
    series: [{ type: 'heatmap', coordinateSystem: 'calendar', data: rows }],
  })
}
/** items: [{label, open, close, low, high}] */
export const candle = (items, fmt = 'inr') => (T) => base(T, {
  grid: grid(false), xAxis: catAxis(T, items.map((d) => d.label)), yAxis: valAxis(T, fmt, { scale: true }),
  tooltip: { trigger: 'item', formatter: (p) => { const d = items[p.dataIndex]; return `<b>${esc(d.label)}</b><br>First day ${f(fmt)(d.open)}<br>Last day ${f(fmt)(d.close)}<br>Lowest ${f(fmt)(d.low)}<br>Highest ${f(fmt)(d.high)}` } },
  series: [{ type: 'candlestick', barMaxWidth: 18, data: items.map((d) => [d.open, d.close, d.low, d.high]), itemStyle: { color: T.up, borderColor: T.up, color0: T.down, borderColor0: T.down } }],
})
export const slope = (left, right, items, fmt = 'inr') => (T) => base(T, {
  grid: { left: 70, right: 130, top: 14, bottom: 26 }, tooltip: { trigger: 'item', formatter: (p) => `${esc(p.seriesName)}<br>${esc(p.name)}: <b>${f(fmt)(p.value)}</b>` },
  xAxis: catAxis(T, [left, right], { boundaryGap: false, axisLabel: { color: T.ink, fontSize: 12 } }), yAxis: valAxis(T, fmt, { show: false, scale: true }),
  series: items.map((d) => { const c = d.b >= d.a ? T.up : T.down; return { name: d.name, type: 'line', data: [d.a, d.b], symbol: 'circle', symbolSize: 9, lineStyle: { width: 2, color: c }, itemStyle: { color: c, borderColor: T.surface, borderWidth: 2 }, endLabel: { show: true, formatter: d.name, color: T.ink, fontSize: 11 }, labelLayout: { moveOverlap: 'shiftY' } } }),
})
/** Rank over time. series: [{name, data:[rank], hot}] */
export const bump = (x, series) => (T) => base(T, {
  grid: { left: 24, right: 110, top: 14, bottom: 26 }, tooltip: { trigger: 'item', formatter: (p) => `${esc(p.seriesName)}<br>${esc(p.name)}: rank <b>${p.value}</b>` },
  xAxis: catAxis(T, x, { boundaryGap: false }), yAxis: valAxis(T, 'num', { inverse: true, min: 1, max: series.length, interval: 1, splitLine: { show: false } }),
  series: series.map((s) => { const c = s.hot || !series.some((o) => o.hot) ? T.s[0] : T.mute; return { name: s.name, type: 'line', smooth: 0.4, data: s.data, z: s.hot ? 5 : 2, symbol: 'circle', symbolSize: s.hot ? 10 : 8, lineStyle: { width: s.hot ? 3 : 2, color: c }, itemStyle: { color: c, borderColor: T.surface, borderWidth: 2 }, emphasis: { focus: 'series', lineStyle: { color: T.s[0] }, itemStyle: { color: T.s[0] } }, endLabel: { show: true, formatter: s.name, color: s.hot ? T.ink : T.ink2, fontSize: 11 } } }),
})
/** One mini chart per item, all on the same scale */
export const smallMultiples = (x, items, fmt = 'inr') => (T) => {
  const cols = 3, rowsN = Math.ceil(items.length / cols), max = Math.max(...items.flatMap((d) => d.data))
  const pos = (i) => ({ left: `${(i % cols) * 33.3 + 1.5}%`, width: '30%', top: `${Math.floor(i / cols) * (100 / rowsN) + 9}%`, height: `${100 / rowsN - 15}%` })
  return base(T, {
    title: items.map((d, i) => ({ text: d.name, left: pos(i).left, top: `${Math.floor(i / cols) * (100 / rowsN)}%`, textStyle: { fontSize: 12, fontWeight: 600, color: T.ink } })),
    tooltip: { trigger: 'axis', valueFormatter: f(fmt) }, grid: items.map((_, i) => pos(i)),
    xAxis: items.map((_, i) => catAxis(T, x, { gridIndex: i, boundaryGap: false, axisLabel: { show: false } })), yAxis: items.map((_, i) => valAxis(T, fmt, { gridIndex: i, max, min: 0, show: false })),
    series: items.map((d, i) => ({ name: d.name, type: 'line', xAxisIndex: i, yAxisIndex: i, data: d.data, showSymbol: false, lineStyle: { width: 2, color: T.s[0] }, itemStyle: { color: T.s[0] }, areaStyle: { color: T.s[0], opacity: 0.14 } })),
  })
}

/* ---------- compare magnitude ---------- */
/** items: [{name, value, hot}]; if any item is hot the rest go grey */
const itemColor = (T, items) => (d) => (items.some((x) => x.hot) && !d.hot ? T.mute : d.color ? colorOf(T, d, 0) : T.s[0])
export const columns = (items, fmt = 'inr') => (T) => base(T, {
  grid: grid(false), tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: f(fmt) }, xAxis: catAxis(T, items.map((d) => d.name)), yAxis: valAxis(T, fmt),
  series: [{ type: 'bar', name: 'Value', barMaxWidth: 26, data: items.map((d) => ({ value: d.value, itemStyle: { color: itemColor(T, items)(d), borderRadius: d.value < 0 ? [0, 0, 4, 4] : [4, 4, 0, 0] } })) }],
})
export const bars = (items, fmt = 'inr') => (T) => base(T, {
  grid: grid(false, { right: 74 }), tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: f(fmt) }, yAxis: names(T, items.map((d) => d.name)), xAxis: valAxis(T, fmt, { splitLine: { show: false }, axisLabel: { show: false } }),
  series: [{ type: 'bar', name: 'Value', barMaxWidth: 16, label: { show: true, position: 'right', color: T.ink2, fontSize: 11, formatter: (p) => f(fmt)(p.value) }, data: items.map((d) => ({ value: d.value, itemStyle: { color: itemColor(T, items)(d), borderRadius: 4 } })) }],
})
export const lollipop = (items, fmt = 'inr') => (T) => base(T, {
  grid: grid(false, { right: 78 }), tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps) => `${esc(ps[0].name)}<br><b>${f(fmt)(ps[0].value)}</b>` }, yAxis: names(T, items.map((d) => d.name)), xAxis: valAxis(T, fmt, { splitLine: { show: false }, axisLabel: { show: false } }),
  series: [{ type: 'bar', barWidth: 2, data: items.map((d) => ({ value: d.value, itemStyle: { color: itemColor(T, items)(d) } })) }, { type: 'scatter', symbolSize: 13, data: items.map((d) => ({ value: d.value, itemStyle: { color: itemColor(T, items)(d) } })), label: { show: true, position: 'right', color: T.ink2, fontSize: 11, formatter: (p) => f(fmt)(p.value) } }],
})
/** Columns side by side (or stacked). series: [{name,data,color}] */
export const grouped = (x, series, fmt = 'inr', o = {}) => (T) => {
  const cat = o.horizontal ? names(T, x) : catAxis(T, x), val = valAxis(T, fmt, o.percent ? { max: 1 } : {})
  return base(T, {
    legend: legend(T, series.length > 1), grid: grid(series.length > 1), tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: f(fmt) },
    xAxis: o.horizontal ? val : cat, yAxis: o.horizontal ? cat : val,
    series: series.map((s, i) => ({ name: s.name, type: 'bar', stack: o.stacked ? 'a' : undefined, data: s.data, barMaxWidth: o.stacked ? 28 : 16, barGap: '12%', itemStyle: { color: colorOf(T, s, i), borderRadius: o.stacked ? 0 : o.horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0], ...(o.stacked ? { borderColor: T.surface, borderWidth: 1 } : {}) } })),
  })
}
export const stacked = (x, series, fmt, o) => grouped(x, series, fmt, { stacked: true, ...o })
export const share100 = (x, series, o) => {
  const tot = x.map((_, i) => series.reduce((s, r) => s + r.data[i], 0) || 1)
  return grouped(x, series.map((s) => ({ ...s, data: s.data.map((v, i) => v / tot[i]) })), 'pct', { stacked: true, percent: true, horizontal: true, ...o })
}
/** Two-sided bars. left/right are positive numbers */
export const butterfly = (x, left, right, fmt = 'inr') => (T) => base(T, {
  legend: legend(T), grid: grid(true), tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v) => f(fmt)(Math.abs(v)) },
  yAxis: names(T, x), xAxis: valAxis(T, fmt, { axisLabel: { color: T.ink2, fontSize: 11, hideOverlap: true, formatter: (v) => af(fmt)(Math.abs(v)) } }),
  series: [[left, 0, -1, [4, 0, 0, 4]], [right, 1, 1, [0, 4, 4, 0]]].map(([s, i, sign, r]) => ({ name: s.name, type: 'bar', stack: 'a', barMaxWidth: 16, data: s.data.map((v) => v * sign), itemStyle: { color: T.s[i], borderRadius: r } })),
})
/** Above / below zero */
export const diverging = (items, fmt = 'pct') => (T) => base(T, {
  grid: grid(false, { left: 10, right: 60 }), tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: f(fmt) }, yAxis: { ...names(T, items.map((d) => d.name)), axisLabel: { color: T.ink, fontSize: 12 }, axisLine: { show: true, onZero: false, lineStyle: { color: 'transparent' } } }, xAxis: valAxis(T, fmt),
  series: [{ type: 'bar', name: 'Change', barMaxWidth: 16, label: { show: true, position: 'right', color: T.ink2, fontSize: 11, formatter: (p) => f(fmt)(p.value) }, data: items.map((d) => ({ value: d.value, itemStyle: { color: d.value >= 0 ? T.up : T.down, borderRadius: d.value >= 0 ? [0, 4, 4, 0] : [4, 0, 0, 4] } })) }],
})
/** items: [{name, a, b}] */
export const dumbbell = (items, la, lb, fmt = 'inr') => (T) => base(T, {
  legend: legend(T, true, { data: [la, lb] }), grid: grid(true), yAxis: names(T, items.map((d) => d.name)), xAxis: valAxis(T, fmt, { scale: true }),
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps) => { const d = items[ps[0].dataIndex]; return `<b>${esc(d.name)}</b><br>${esc(la)}: ${f(fmt)(d.a)}<br>${esc(lb)}: ${f(fmt)(d.b)}` } },
  series: [
    { type: 'custom', silent: true, data: items.map((d, i) => [d.a, d.b, i]), encode: { x: [0, 1], y: 2 }, renderItem: (_, api) => { const p = api.coord([api.value(0), api.value(2)]), q = api.coord([api.value(1), api.value(2)]); return { type: 'line', shape: { x1: p[0], y1: p[1], x2: q[0], y2: q[1] }, style: { stroke: T.axis, lineWidth: 3 } } } },
    { name: la, type: 'scatter', symbolSize: 12, data: items.map((d) => d.a), itemStyle: { color: T.mute, borderColor: T.surface, borderWidth: 2 } },
    { name: lb, type: 'scatter', symbolSize: 14, data: items.map((d) => d.b), itemStyle: { color: T.s[0], borderColor: T.surface, borderWidth: 2 } },
  ],
})
/** Actual (thin) against target (wide). items: [{name, value, target}] */
export const bullet = (items, fmt = 'inr', la = 'Actual', lb = 'Target') => (T) => base(T, {
  legend: legend(T), grid: grid(true), tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: f(fmt) }, yAxis: names(T, items.map((d) => d.name)), xAxis: valAxis(T, fmt),
  series: [{ name: lb, type: 'bar', barWidth: 20, barGap: '-75%', data: items.map((d) => d.target), itemStyle: { color: T.mute, opacity: 0.6, borderRadius: 4 } }, { name: la, type: 'bar', barWidth: 10, z: 3, data: items.map((d) => d.value), itemStyle: { color: T.s[0], borderRadius: 4 } }],
})
export const pictorial = (items, fmt = 'num') => (T) => base(T, {
  grid: grid(false, { right: 70 }), tooltip: { trigger: 'axis', axisPointer: { type: 'none' }, valueFormatter: f(fmt) }, yAxis: names(T, items.map((d) => d.name)), xAxis: valAxis(T, fmt, { show: false }),
  series: [{ type: 'pictorialBar', name: 'Visitors', symbol: 'path://M12 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM5 22v-6a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v6z', symbolRepeat: true, symbolSize: [12, 18], symbolMargin: 2, symbolClip: true, data: items.map((d) => ({ value: d.value, itemStyle: { color: itemColor(T, items)(d) } })), label: { show: true, position: 'right', color: T.ink2, fontSize: 11, formatter: (p) => f(fmt)(p.value) } }],
})
/** Radial columns, e.g. hours round a clock */
export const radial = (items, fmt = 'inr') => (T) => base(T, {
  tooltip: { trigger: 'item', valueFormatter: f(fmt) }, polar: { radius: ['18%', '82%'], center: ['50%', '52%'] },
  angleAxis: { type: 'category', data: items.map((d) => d.name), startAngle: 90, axisLine: { lineStyle: { color: T.axis } }, axisTick: { show: false }, axisLabel: { color: T.ink2, fontSize: 11 } }, radiusAxis: { axisLabel: { show: false }, axisLine: { show: false }, axisTick: { show: false }, splitLine: { lineStyle: { color: T.grid } } },
  series: [{ type: 'bar', coordinateSystem: 'polar', data: items.map((d) => ({ name: d.name, value: d.value, itemStyle: { color: itemColor(T, items)(d), borderRadius: 4 } })) }],
})
/** Start, ups and downs, total. items: [{name, value, total}] */
export const waterfall = (items, fmt = 'inr') => (T) => {
  let run = 0
  const d = items.map((x) => { const from = x.total ? 0 : run; run = x.total ? x.value : run + x.value; return { ...x, lo: Math.min(from, run), hi: Math.max(from, run) } })
  return base(T, {
    grid: grid(false, { top: 26 }), xAxis: catAxis(T, d.map((x) => x.name), { axisLabel: { color: T.ink2, fontSize: 11, interval: 0, width: 66, overflow: 'break' } }), yAxis: valAxis(T, fmt),
    tooltip: { trigger: 'item', formatter: (p) => `${esc(d[p.dataIndex].name)}<br><b>${f(fmt)(d[p.dataIndex].value)}</b>` },
    series: [{ type: 'custom', data: d.map((x, i) => [i, x.lo, x.hi]), encode: { x: 0, y: [1, 2] }, renderItem: (p, api) => {
      const x = d[p.dataIndex], a = api.coord([api.value(0), api.value(2)]), b = api.coord([api.value(0), api.value(1)]), w = Math.min(40, api.size([1, 0])[0] * 0.62)
      return { type: 'group', children: [{ type: 'rect', shape: { x: a[0] - w / 2, y: a[1], width: w, height: Math.max(2, b[1] - a[1]), r: 3 }, style: { fill: x.total ? T.s[0] : x.value >= 0 ? T.s[2] : T.s[7] } }, { type: 'text', style: { text: af(fmt)(x.value), x: a[0], y: a[1] - 5, fill: T.ink2, fontSize: 11, align: 'center', verticalAlign: 'bottom' } }] }
    } }],
  })
}
/** Share of total and running share on one percentage axis */
export const pareto = (items, fmt = 'inr') => (T) => {
  const tot = items.reduce((s, d) => s + d.value, 0) || 1; let run = 0
  const cum = items.map((d) => (run += d.value) / tot)
  return base(T, {
    legend: legend(T), grid: grid(true), xAxis: catAxis(T, items.map((d) => d.name), { axisLabel: { color: T.ink2, fontSize: 11, hideOverlap: true, width: 80, overflow: 'truncate' } }), yAxis: valAxis(T, 'pct', { max: 1, interval: 0.25 }),
    tooltip: { trigger: 'axis', formatter: (ps) => `<b>${esc(ps[0].name)}</b><br>${f(fmt)(items[ps[0].dataIndex].value)} · ${f('pct')(ps[0].value)}<br>Running total ${f('pct')(cum[ps[0].dataIndex])}` },
    series: [{ name: 'Share', type: 'bar', barMaxWidth: 24, data: items.map((d) => d.value / tot), itemStyle: { color: T.s[0], borderRadius: [4, 4, 0, 0] } }, { name: 'Running share', type: 'line', data: cum, showSymbol: items.length < 14, symbolSize: 8, lineStyle: { width: 2, color: T.s[1] }, itemStyle: { color: T.s[1] } }],
  })
}

/* ---------- parts of a whole ---------- */
const slices = (T, items) => items.map((d, i) => ({ name: d.name, value: Math.max(0, d.value), itemStyle: { color: colorOf(T, d, i), ...gap(T) } }))
const pieLabel = (T) => ({ width: 66, overflow: 'break', color: T.ink, fontSize: 11, formatter: (p) => `${p.name}\n${p.percent.toFixed(1)}%` })
export const donut = (items, fmt = 'inr', centre) => (T) => base(T, {
  tooltip: { trigger: 'item', valueFormatter: f(fmt) },
  title: centre ? { text: centre[0], subtext: centre[1], left: 'center', top: '40%', textStyle: { fontSize: 18, color: T.ink, fontWeight: 650 }, subtextStyle: { color: T.ink2, fontSize: 11 } } : undefined,
  series: [{ type: 'pie', radius: ['38%', '55%'], minShowLabelAngle: 4, data: slices(T, items), label: pieLabel(T), labelLine: { length: 8, length2: 8 } }],
})
export const pie = (items, fmt = 'inr') => (T) => base(T, { tooltip: { trigger: 'item', valueFormatter: f(fmt) }, series: [{ type: 'pie', radius: '55%', minShowLabelAngle: 4, data: slices(T, items), label: pieLabel(T), labelLine: { length: 8, length2: 8 } }] })
export const rose = (items, fmt = 'inr') => (T) => base(T, { tooltip: { trigger: 'item', valueFormatter: f(fmt) }, series: [{ type: 'pie', roseType: 'area', radius: ['12%', '58%'], minShowLabelAngle: 2, data: slices(T, items), itemStyle: { borderRadius: 4 }, label: { color: T.ink, fontSize: 11, width: 66, overflow: 'break' }, labelLine: { length: 6, length2: 6 } }] })
/** items: [{name, value, color, children:[{name,value}]}] */
export const treemap = (items, fmt = 'inr') => (T) => base(T, {
  tooltip: { formatter: (p) => `${esc(p.name)}<br><b>${f(fmt)(p.value)}</b>` },
  series: [{ type: 'treemap', roam: false, nodeClick: false, breadcrumb: { show: false }, left: 0, right: 0, top: 0, bottom: 0, data: items.map((d, i) => { const c = colorOf(T, d, i); return { ...d, itemStyle: { color: c }, label: { color: on(c) }, upperLabel: { show: !!d.children, height: 20, color: T.ink, fontSize: 11, fontWeight: 650, overflow: 'truncate' }, children: d.children?.map((k) => ({ ...k, itemStyle: { color: c }, label: { color: on(c) } })) } }), label: { fontSize: 11, overflow: 'truncate' }, itemStyle: { borderColor: T.surface, gapWidth: 2, borderWidth: 0 }, levels: [{ itemStyle: { gapWidth: 4 } }, { itemStyle: { gapWidth: 1 } }] }],
})
export const sunburst = (items, fmt = 'inr') => (T) => base(T, {
  tooltip: { formatter: (p) => `${esc(p.name)}<br><b>${f(fmt)(p.value)}</b>` },
  series: [{ type: 'sunburst', nodeClick: false, radius: ['16%', '94%'], sort: null, itemStyle: { borderColor: T.surface, borderWidth: 2 }, data: items.map((d, i) => { const c = colorOf(T, d, i); return { ...d, itemStyle: { color: c }, label: { color: on(c) }, children: d.children?.map((k) => ({ ...k, itemStyle: { color: c, opacity: 0.65 }, label: { color: T.ink } })) } }), label: { fontSize: 10, minAngle: 9, width: 70, overflow: 'truncate' }, levels: [{}, { r0: '16%', r: '54%' }, { r0: '54%', r: '94%' }] }],
})
export const funnel = (items, fmt = 'num') => (T) => base(T, {
  tooltip: { trigger: 'item', valueFormatter: f(fmt) },
  series: [{ type: 'funnel', left: '6%', right: '34%', top: 6, bottom: 6, minSize: '18%', sort: 'none', gap: 2, data: items.map((d, i) => ({ name: d.name, value: d.value, itemStyle: { color: T.ord[Math.min(i, 5)], borderWidth: 0 } })), label: { position: 'right', color: T.ink, fontSize: 12, formatter: (p) => `${p.name}  ${f(fmt)(p.value)}` }, labelLine: { length: 10, lineStyle: { color: T.axis } } }],
})
/** 100 squares, each 1% */
export const waffle = (items) => (T) => {
  const tot = items.reduce((s, d) => s + d.value, 0) || 1; const cells = []; let run = 0
  const ends = items.map((d) => Math.round(((run += d.value) / tot) * 100))
  for (let i = 0; i < 100; i++) cells.push([i % 10, Math.floor(i / 10), ends.findIndex((e) => i < e)])
  return base(T, {
    legend: legend(T), tooltip: { trigger: 'item', formatter: (p) => `${esc(p.seriesName)}: <b>${f('pct')(items[p.seriesIndex].value / tot)}</b>` }, grid: { left: 'center', width: 220, top: 46, height: 220 },
    xAxis: { type: 'category', show: false, data: [...Array(10).keys()] }, yAxis: { type: 'category', show: false, inverse: true, data: [...Array(10).keys()] },
    series: items.map((d, i) => ({ name: d.name, type: 'scatter', symbol: 'roundRect', symbolSize: 19, data: cells.filter((c) => c[2] === i).map((c) => [c[0], c[1]]), itemStyle: { color: colorOf(T, d, i) } })),
  })
}

/* ---------- relationships, spread and flow ---------- */
/** cells: [xi, yi, value] */
export const heatmap = (x, y, cells, fmt = 'inr', o = {}) => (T) => {
  const vals = cells.map((c) => c[2]).filter((v) => v != null), m = Math.max(...vals.map(Math.abs), 1e-9)
  return base(T, {
    grid: grid(false, { bottom: 40, right: 6 }), tooltip: { formatter: (p) => `${esc(y[p.data[1]])} · ${esc(x[p.data[0]])}<br><b>${f(fmt)(p.data[2])}</b>` },
    xAxis: catAxis(T, x, { axisLine: { show: false }, ...(x.length <= 9 && { axisLabel: { color: T.ink2, fontSize: 10, interval: 0, width: 56, overflow: 'break' } }) }), yAxis: names(T, y),
    visualMap: visual(T, vals, fmt, o.diverging ? { min: -m, max: m, text: [f(fmt)(m), f(fmt)(-m)], inRange: { color: [T.s[7], T.mid, T.s[0]] } } : {}),
    series: [{ type: 'heatmap', data: cells, itemStyle: { borderColor: T.surface, borderWidth: 2, borderRadius: 3 } }],
  })
}
/** items: [{name, x, y, size, hot}] */
export const bubble = (items, xl, yl, xf = 'num', yf = 'inr', sf = 'inr', sl = 'Size', o = {}) => (T) => {
  const max = Math.max(...items.map((d) => d.size ?? 1), 1e-9)
  // With many bubbles only the largest are named; the rest are in the tooltip and table
  const cut = items.length > 20 ? [...items].map((d) => d.size ?? 0).sort((a, b) => b - a)[11] : -1
  return base(T, {
    grid: grid(false, { top: 26, bottom: 24, right: 30 }), tooltip: { trigger: 'item', formatter: (p) => { const d = items[p.dataIndex]; return `<b>${esc(d.name)}</b><br>${esc(xl)}: ${f(xf)(d.x)}<br>${esc(yl)}: ${f(yf)(d.y)}${d.size != null ? `<br>${esc(sl)}: ${f(sf)(d.size)}` : ''}` } },
    xAxis: valAxis(T, xf, { scale: true, name: xl, nameLocation: 'middle', nameGap: 28, nameTextStyle: { color: T.ink2 } }), yAxis: valAxis(T, yf, { scale: true, name: yl, nameTextStyle: { color: T.ink2, align: 'left' } }),
    series: [{ type: 'scatter', data: items.map((d) => ({ value: [d.x, d.y], itemStyle: { color: itemColor(T, items)(d), opacity: 0.78, borderColor: T.surface, borderWidth: 2 } })), symbolSize: (_, p) => (items[p.dataIndex].size == null ? 10 : 9 + 34 * Math.sqrt(Math.max(0, items[p.dataIndex].size) / max)), label: { show: o.labels ?? items.length < 12, position: 'top', color: T.ink2, fontSize: 11, formatter: (p) => ((items[p.dataIndex].size ?? 0) >= cut ? items[p.dataIndex].name : '') }, labelLayout: { hideOverlap: true } }],
  })
}
export const scatter = (items, xl, yl, xf, yf, o) => bubble(items, xl, yl, xf, yf, undefined, undefined, { labels: false, ...o })
const quant = (s, q) => { const p = (s.length - 1) * q, i = Math.floor(p); return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (p - i) }
/** groups: [{name, values}] */
export const boxplot = (groups, fmt = 'inr') => (T) => base(T, {
  grid: grid(false), yAxis: names(T, groups.map((g) => g.name)), xAxis: valAxis(T, fmt, { scale: true }),
  tooltip: { trigger: 'item', formatter: (p) => { const v = p.data.value; return `<b>${esc(p.name)}</b><br>Highest ${f(fmt)(v[4])}<br>Upper quarter ${f(fmt)(v[3])}<br>Middle ${f(fmt)(v[2])}<br>Lower quarter ${f(fmt)(v[1])}<br>Lowest ${f(fmt)(v[0])}` } },
  series: [{ type: 'boxplot', boxWidth: [8, 18], data: groups.map((g) => { const s = [...g.values].sort((a, b) => a - b); return { name: g.name, value: [0, 0.25, 0.5, 0.75, 1].map((q) => quant(s, q)) } }), itemStyle: { color: T.track, borderColor: T.s[0], borderWidth: 1.5 } }],
})
export const histogram = (values, fmt = 'inr', unit = 'Days', n = 12) => (T) => {
  const lo = Math.min(...values), hi = Math.max(...values), w = (hi - lo) / n || 1, bins = Array(n).fill(0)
  values.forEach((v) => { bins[Math.min(n - 1, Math.floor((v - lo) / w))]++ })
  return base(T, {
    grid: grid(false, { bottom: 24 }), tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (ps) => { const i = ps[0].dataIndex; return `${f(fmt)(lo + i * w)} to ${f(fmt)(lo + (i + 1) * w)}<br><b>${ps[0].value}</b> ${unit.toLowerCase()}` } },
    xAxis: catAxis(T, bins.map((_, i) => af(fmt)(lo + i * w))), yAxis: valAxis(T, 'num', { minInterval: 1, name: unit, nameTextStyle: { color: T.ink2, align: 'left' } }), series: [{ type: 'bar', barCategoryGap: 2, data: bins, itemStyle: { color: T.s[0], borderRadius: [4, 4, 0, 0] } }],
  })
}
/** axes: [{name,max}], items (max 3): [{name, values, raw}] */
export const radar = (axes, items) => (T) => base(T, {
  legend: legend(T, items.length > 1), tooltip: { trigger: 'item', formatter: (p) => `<b>${esc(p.name)}</b><br>${axes.map((a, i) => `${esc(a.name)}: ${esc(p.data.raw?.[i] ?? p.data.value[i])}`).join('<br>')}` },
  radar: { center: ['50%', '56%'], radius: '58%', indicator: axes, axisName: { color: T.ink2, fontSize: 11 }, splitArea: { show: false }, splitLine: { lineStyle: { color: T.grid } }, axisLine: { lineStyle: { color: T.grid } } },
  series: [{ type: 'radar', symbolSize: 7, data: items.map((d, i) => ({ name: d.name, value: d.values, raw: d.raw, lineStyle: { width: 2, color: T.s[i] }, itemStyle: { color: T.s[i] }, areaStyle: { color: T.s[i], opacity: 0.12 } })) }],
})
/** dims: [{name, fmt}], items: [{name, values, hot}] */
export const parallel = (dims, items) => (T) => base(T, {
  tooltip: { trigger: 'item', formatter: (p) => `<b>${esc(p.name)}</b><br>${dims.map((d, i) => `${esc(d.name)}: ${f(d.fmt)(p.value[i])}`).join('<br>')}` },
  parallel: { left: 46, right: 46, top: 34, bottom: 14 },
  parallelAxis: dims.map((d, i) => ({ dim: i, name: d.name, scale: true, nameTextStyle: { color: T.ink, fontSize: 11 }, axisLine: { lineStyle: { color: T.axis } }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { color: T.ink2, fontSize: 10, formatter: af(d.fmt) } })),
  series: [{ type: 'parallel', smooth: 0.2, data: items.map((d) => ({ name: d.name, value: d.values, lineStyle: { width: d.hot ? 3.5 : 2, opacity: 0.85, color: itemColor(T, items)(d) } })), emphasis: { lineStyle: { width: 4, opacity: 1, color: T.s[1] } } }],
})
/** links: [from, to, value]; nodeColor: {name: slot} */
export const sankey = (links, fmt = 'inr', nodeColor = {}) => (T) => {
  const nodes = [...new Set(links.flatMap((l) => [l[0], l[1]]))]
  return base(T, {
    tooltip: { trigger: 'item', valueFormatter: f(fmt) },
    series: [{ type: 'sankey', left: 4, right: 128, top: 8, bottom: 8, nodeWidth: 12, nodeGap: 9, draggable: false, emphasis: { focus: 'adjacency' }, data: nodes.map((n) => ({ name: n, itemStyle: { color: n in nodeColor ? T.s[nodeColor[n]] : T.s[0], borderWidth: 0 } })), links: links.filter((l) => l[2] > 0).map(([source, target, value]) => ({ source, target, value })), lineStyle: { color: 'source', opacity: 0.25, curveness: 0.5 }, label: { color: T.ink, fontSize: 11 } }],
  })
}
export const chord = (links, fmt = 'inr', nodeColor = {}) => (T) => {
  const nodes = [...new Set(links.flatMap((l) => [l[0], l[1]]))]
  return base(T, {
    tooltip: { trigger: 'item', valueFormatter: f(fmt) },
    series: [{ type: 'chord', radius: ['46%', '52%'], center: ['50%', '50%'], padAngle: 2, data: nodes.map((n) => ({ name: n, itemStyle: { color: n in nodeColor ? T.s[nodeColor[n]] : T.mute } })), links: links.filter((l) => l[2] > 0).map(([source, target, value]) => ({ source, target, value })), lineStyle: { color: 'target', opacity: 0.35 }, label: { show: true, color: T.ink, fontSize: 11 }, emphasis: { focus: 'adjacency' } }],
  })
}
/** Progress against 100%. value may exceed 1 */
export const gauge = (value, label, o = {}) => (T) => {
  const max = o.max || 1.2, v = value || 0
  return base(T, {
    tooltip: { show: false },
    series: [{ type: 'gauge', startAngle: 205, endAngle: -25, min: 0, max, center: ['50%', '60%'], radius: '92%', progress: { show: true, width: 16, roundCap: true, itemStyle: { color: T.s[0] } }, pointer: { show: false }, axisLine: { roundCap: true, lineStyle: { width: 16, color: [[1, T.track]] } }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, anchor: { show: false }, title: { offsetCenter: [0, '26%'], color: T.ink2, fontSize: 12 }, detail: { offsetCenter: [0, '-4%'], color: T.ink, fontSize: 30, fontWeight: 650, formatter: () => (o.text ?? f('pct')(value)) }, data: [{ value: Math.min(v, max), name: label }] }],
  })
}
/** Concentric progress rings. items: [{name, value 0..1}] */
export const rings = (items) => (T) => base(T, {
  tooltip: { trigger: 'item', valueFormatter: f('pct') }, polar: { radius: ['22%', '92%'], center: ['50%', '50%'] }, angleAxis: { max: Math.max(1, ...items.map((d) => d.value)) * 1.34, startAngle: 90, show: false },
  radiusAxis: { type: 'category', data: items.map((d) => d.name), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: T.ink, fontSize: 11, interval: 0 } },
  series: [{ type: 'bar', coordinateSystem: 'polar', roundCap: true, barWidth: '56%', data: items.map((d) => ({ name: d.name, value: d.value, itemStyle: { color: itemColor(T, items)(d) } })) }],
})
