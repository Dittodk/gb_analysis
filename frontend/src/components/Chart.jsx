import { createContext, useContext, useEffect, useRef } from 'react'
import * as echarts from 'echarts'
import { THEMES } from '../lib/charts.js'

export const ThemeContext = createContext('light')
const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Chart({ option, label }) {
  const el = useRef(null), inst = useRef(null), theme = useContext(ThemeContext)
  useEffect(() => {
    const c = (inst.current = echarts.init(el.current))
    const ro = new ResizeObserver(() => c.resize())
    ro.observe(el.current)
    return () => { ro.disconnect(); c.dispose() }
  }, [])
  useEffect(() => { inst.current.setOption({ ...option(THEMES[theme]), ...(calm && { animation: false }) }, true) }, [option, theme])
  return <div ref={el} className="plot" role="img" aria-label={label} />
}

export function Spark({ data }) {
  const v = data.filter(Number.isFinite)
  if (v.length < 3) return null
  const lo = Math.min(...v), hi = Math.max(...v), pts = v.map((y, i) => `${(i / (v.length - 1)) * 100},${26 - ((y - lo) / (hi - lo || 1)) * 24}`).join(' ')
  return <svg className="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><polyline points={pts} /></svg>
}
