import { useState } from 'react'
import { signIn } from '../data/api.js'

export default function Login({ onDone }) {
  const [error, setError] = useState(null), [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    setBusy(true); setError(null)
    try { await signIn(d.get('email'), d.get('password')); onDone() } catch (err) { setError(err.message); setBusy(false) }
  }
  return (
    <main className="login">
      <form className="card" onSubmit={submit}>
        <h1>Ganga Bakers Business Analysis</h1>
        <label>Email<input name="email" type="email" autoComplete="username" required autoFocus /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p className="wrong" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  )
}
