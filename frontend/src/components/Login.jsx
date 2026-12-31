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
      <form className="card" onSubmit={submit}>
        <img src="/logo.png" alt="Ganga Bakery &amp; Sweets, since 1988" width="168" height="168" />
        <h1>Ganga Bakers Business Analysis</h1>
        <label>Username<input name="username" autoComplete="username" autoCapitalize="none" spellCheck="false" required autoFocus /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p className="wrong" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        {usingDummyData && <p className="hint">Demo with dummy data</p>}
      </form>
    </main>
  )
}
