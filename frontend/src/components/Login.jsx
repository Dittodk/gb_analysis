import { useState } from 'react'
import { signIn, usingDummyData } from '../data/api.js'

export default function Login({ onDone }) {
  const [error, setError] = useState(null), [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    setBusy(true); setError(null)
    try { await signIn(d.get('username').trim(), d.get('password')); onDone() } catch (err) { setError(err.message); setBusy(false) }
  }
  return (
    <main className="login">
      <div className="wall"><img src="/logo-3d.webp" alt="Ganga Bakery &amp; Sweets, since 1988" width="1120" height="1120" /></div>
      <form onSubmit={submit}>
        <h1>Business Analysis</h1>
        <p>Sales, stock, footfall and accounts for all nine branches.</p>
        <label>Username<input name="username" autoComplete="username" autoCapitalize="none" spellCheck="false" required autoFocus /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p className="wrong" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        {usingDummyData && <p className="hint">This is a demo. All figures are made up.</p>}
      </form>
    </main>
  )
}
