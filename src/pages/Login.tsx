import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Login() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    const result =
      mode === 'signup'
        ? await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName } },
          })
        : await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    if (!result.data.session) {
      setError('Account created. Check your email to confirm it, then log in.')
      return
    }
    navigate('/')
  }

  const input = 'w-full rounded-lg border border-emerald-200 bg-white px-3 py-2'

  return (
    <div className="min-h-screen bg-emerald-50 p-6">
      <Link to="/" className="text-emerald-700 underline">Back</Link>
      <form onSubmit={handleSubmit} className="mx-auto mt-8 flex max-w-sm flex-col gap-3">
        <h2 className="text-2xl font-bold text-emerald-700">
          {mode === 'login' ? 'Mag-log in' : 'Gumawa ng account'}
        </h2>
        {mode === 'signup' && (
          <input
            className={input}
            placeholder="Buong pangalan"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        )}
        <input
          className={input}
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          className={input}
          type="password"
          placeholder="Password (at least 6 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-white disabled:opacity-50"
        >
          {busy ? 'Sandali lang...' : mode === 'login' ? 'Mag-log in' : 'Mag-sign up'}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login')
            setError('')
          }}
          className="text-sm text-emerald-700 underline"
        >
          {mode === 'login' ? 'Wala pang account? Mag-sign up' : 'May account na? Mag-log in'}
        </button>
      </form>
    </div>
  )
}