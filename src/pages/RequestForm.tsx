import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'

const MUNICIPALITIES = ['Legazpi City', 'Daraga', 'Camalig']

type Info = {
  id: string
  full_name: string
  worker_services: { category_id: number; categories: { name: string } }[]
}

export default function RequestForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const [result, setResult] = useState<{ id: string; worker: Info | null } | null>(null)
  const [categoryId, setCategoryId] = useState('')
  const [description, setDescription] = useState('')
  const [municipality, setMunicipality] = useState('')
  const [barangay, setBarangay] = useState('')
  const [date, setDate] = useState('')
  const [price, setPrice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    ;(async () => {
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, worker_services(category_id, categories(name))')
        .eq('id', id)
        .maybeSingle()
      if (!cancelled) setResult({ id, worker: (data ?? null) as unknown as Info | null })
    })()
    return () => {
      cancelled = true
    }
  }, [id])

  if (authLoading) return <p className="p-6 text-emerald-800">Sandali lang...</p>
  if (!user) return <Navigate to="/login" replace />

  const loading = result?.id !== id
  const worker = result?.worker
  const services = worker?.worker_services ?? []
  const category = categoryId || (services.length === 1 ? String(services[0].category_id) : '')
  const isSelf = user.id === id

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!user || !id) return
    setError('')
    setBusy(true)
    const { error } = await supabase.from('requests').insert({
      customer_id: user.id,
      worker_id: id,
      category_id: Number(category),
      description: description.trim(),
      municipality: municipality || null,
      barangay: barangay.trim() || null,
      preferred_date: date || null,
      offered_price: price ? Number(price) : null,
    })
    setBusy(false)
    if (error) {
      setError(error.message)
      return
    }
    navigate('/requests')
  }

  const field = 'w-full rounded-lg border border-emerald-200 bg-white px-3 py-2'

  return (
    <div className="min-h-screen bg-emerald-50 p-6">
      <Link to={`/workers/${id}`} className="text-emerald-700 underline">Bumalik</Link>

      {loading && <p className="mt-6 text-emerald-800">Sandali lang...</p>}
      {!loading && !worker && <p className="mt-6 text-emerald-800">Hindi nahanap ang worker.</p>}

      {!loading && worker && (
        <form onSubmit={handleSubmit} className="mx-auto mt-6 flex max-w-sm flex-col gap-3">
          <h2 className="text-2xl font-bold text-emerald-700">Request kay {worker.full_name}</h2>

          {isSelf && (
            <p className="text-sm text-red-600">Hindi ka puwedeng mag-request sa sarili mong profile.</p>
          )}

          <select
            className={field}
            value={category}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            <option value="">Anong serbisyo?</option>
            {services.map((s) => (
              <option key={s.category_id} value={s.category_id}>
                {s.categories.name}
              </option>
            ))}
          </select>

          <textarea
            className={field}
            rows={4}
            maxLength={1000}
            placeholder="Ano ang kailangan mong ipagawa?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />

          <select className={field} value={municipality} onChange={(e) => setMunicipality(e.target.value)}>
            <option value="">Bayan o lungsod</option>
            {MUNICIPALITIES.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <input
            className={field}
            placeholder="Barangay"
            value={barangay}
            onChange={(e) => setBarangay(e.target.value)}
          />

          <label className="text-sm text-emerald-800">
            Gustong petsa (optional)
            <input className={field} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          <input
            className={field}
            type="number"
            min={0}
            placeholder="Alok na presyo sa ₱ (optional)"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={busy || isSelf}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-white disabled:opacity-50"
          >
            {busy ? 'Sandali lang...' : 'Ipadala ang request'}
          </button>
        </form>
      )}
    </div>
  )
}