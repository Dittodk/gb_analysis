// The only file that knows where data comes from.
// No VITE_API_URL  -> dummy data generated in the browser.
// VITE_API_URL set -> Laravel API (see backend/README.md).


const BASE = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '')
export const usingDummyData = !BASE
const TARGET_KEY = 'gb.targets'

async function call(path, options = {}) {
  const token = localStorage.getItem('gb.token')
  const res = await fetch(BASE + path, {
    ...options,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
  })
  if (!res.ok) {
    if (res.status === 401) forget()
    const { message } = await res.json().catch(() => ({}))
    throw new Error(res.status === 401 ? 'You are not signed in to the API.' : message || `The API returned an error (${res.status}).`)
  }
  return res.status === 204 ? null : res.json()
}

let savedMeta
// Demo sign-in for dummy data only. It ships inside the page, so it protects nothing: real figures need the API.
const DEMO = { username: 'gbadmin', password: 'gb@1988' }

export const isSignedIn = () => !!localStorage.getItem('gb.token')
/** Drops the token and tells the app to show the sign-in page. */
function forget() {
  savedMeta = undefined
  localStorage.removeItem('gb.token')
  dispatchEvent(new Event('gb:signed-out'))
}
export async function signIn(username, password) {
  if (usingDummyData) {
    if (username.toLowerCase() !== DEMO.username || password !== DEMO.password) throw new Error('The username or password is not correct.')
    return localStorage.setItem('gb.token', 'demo')
  }
  const { token } = await call('/api/v1/login', { method: 'POST', body: JSON.stringify({ username, password }) })
  localStorage.setItem('gb.token', token)
}
export const signOut = () => usingDummyData ? forget() : call('/api/v1/logout', { method: 'POST' }).catch(() => {}).finally(forget)

export async function getMeta() {
  if (savedMeta) return savedMeta
  if (BASE) return (savedMeta = await call('/api/v1/meta'))
  const { mockMeta } = await import('./mock.js')
  return mockMeta()
}
export async function getSnapshot({ from, to }) {
  if (BASE) return call(`/api/v1/snapshot?from=${from}&to=${to}`)
  const { mockSnapshot } = await import('./mock.js')
  const snap = mockSnapshot({ from, to })
  return { ...snap, targets: { ...snap.targets, ...readLocal() } }
}
const readLocal = () => { try { return JSON.parse(localStorage.getItem(TARGET_KEY)) || {} } catch { return {} } }

/** targets: { 'branch-id|YYYY-MM': amount } */
export async function saveTargets(targets) {
  if (BASE) return call('/api/v1/targets', { method: 'PUT', body: JSON.stringify({ targets }) })
  localStorage.setItem(TARGET_KEY, JSON.stringify({ ...readLocal(), ...targets }))
}
