import { useSearchParams } from 'react-router-dom'

/** Branch and period live in the address, so a view can be bookmarked or shared. */
export function useFilters() {
  const [q, setQ] = useSearchParams()
  const set = (changes) => setQ((old) => {
    const n = new URLSearchParams(old)
    for (const [k, v] of Object.entries(changes)) v ? n.set(k, v) : n.delete(k)
    return n
  }, { replace: true })
  const keep = new URLSearchParams([...q].filter(([k]) => ['branch', 'period', 'from', 'to'].includes(k))).toString()
  return {
    branch: q.get('branch') || 'all', period: q.get('period') || '30d', from: q.get('from'), to: q.get('to'),
    setBranch: (b) => set({ branch: b === 'all' ? null : b }), set,
    link: (path) => ({ pathname: path, search: keep ? `?${keep}` : '' }),
  }
}
