import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'

type Req = {
  id: number
  status: string
  description: string
  municipality: string | null
  barangay: string | null
  preferred_date: string | null
  offered_price: number | null
  created_at: string
  customer_id: string
  worker_id: string
  customer: { full_name: string }
  worker: { full_name: string }
  categories: { name: string }
}

const STATUS: Record<string, string> = {
  new: 'Bago',
  accepted: 'Tinanggap',
  declined: 'Tinanggihan',
  cancelled: 'Kinansela',
  done: 'Tapos na',
}

function RequestCard({
  req,
  role,
  onAction,
}: {
  req: Req
  role: 'customer' | 'worker'
  onAction: (id: number, status: string) => void
}) {
  const btn = 'rounded-lg px-3 py-1.5 text-sm text-white'
  return (
    <li className="rounded-xl bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold text-emerald-900">
          {req.categories.name} · {role === 'customer' ? req.worker.full_name : req.customer.full_name}
        </p>
        <span className="shrink-0 rounded bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700">
          {STATUS[req.status] ?? req.status}
        </span>
      </div>
      <p className="mt-1 text-emerald-900">{req.description}</p>
      <p className="mt-1 text-sm text-emerald-800">
        {[req.barangay, req.municipality].filter(Boolean).join(', ')}
        {req.preferred_date && ` · ${req.preferred_date}`}
        {req.offered_price != null && ` · ₱${req.offered_price}`}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
         <Link to={`/requests/${req.id}`} className={`${btn} bg-emerald-800`}>
          Buksan
        </Link>
        {role === 'worker' && req.status === 'new' && (
          <>
            <button className={`${btn} bg-emerald-600`} onClick={() => onAction(req.id, 'accepted')}>
              Tanggapin
            </button>
            <button className={`${btn} bg-red-600`} onClick={() => onAction(req.id, 'declined')}>
              Tanggihan
            </button>
          </>
        )}
        {role === 'customer' && req.status === 'accepted' && (
          <button className={`${btn} bg-emerald-600`} onClick={() => onAction(req.id, 'done')}>
            Tapos na
          </button>
        )}
        {role === 'customer' && (req.status === 'new' || req.status === 'accepted') && (
          <button className={`${btn} bg-red-600`} onClick={() => onAction(req.id, 'cancelled')}>
            Kanselahin
          </button>
        )}
      </div>
    </li>
  )
}

export default function MyRequests() {
  const { user, loading: authLoading } = useAuth()
  const [version, setVersion] = useState(0)
  const [actionError, setActionError] = useState('')
  const [result, setResult] = useState<{ key: string; requests: Req[]; error: string } | null>(null)

  const key = `${user?.id}|${version}`
  const loading = result?.key !== key

  useEffect(() => {
    if (!user) return
    let cancelled = false
    ;(async () => {
      const { data, error } = await supabase
        .from('requests')
        .select(
          `id, status, description, municipality, barangay, preferred_date, offered_price,
           created_at, customer_id, worker_id,
           customer:profiles!requests_customer_id_fkey(full_name),
           worker:profiles!requests_worker_id_fkey(full_name),
           categories(name)`,
        )
        .order('created_at', { ascending: false })
      if (!cancelled) {
        setResult({ key, requests: (data ?? []) as unknown as Req[], error: error?.message ?? '' })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [key, user])

  async function handleAction(id: number, status: string) {
    setActionError('')
    const { error } = await supabase.from('requests').update({ status }).eq('id', id)
    if (error) setActionError(error.message)
    setVersion((v) => v + 1)
  }

  if (authLoading) return <p className="p-6 text-emerald-800">Sandali lang...</p>
  if (!user) return <Navigate to="/login" replace />

  const all = result?.requests ?? []
  const mine = all.filter((r) => r.customer_id === user.id)
  const forMe = all.filter((r) => r.worker_id === user.id)

  return (
    <div className="min-h-screen bg-emerald-50 p-6">
      <Link to="/" className="text-emerald-700 underline">Back</Link>
      <h2 className="mt-4 text-2xl font-bold text-emerald-700">Mga request</h2>

      {loading && <p className="mt-6 text-emerald-800">Sandali lang...</p>}
      {!loading && result?.error && <p className="mt-6 text-red-600">{result.error}</p>}
      {actionError && <p className="mt-4 text-red-600">{actionError}</p>}

      {!loading && !result?.error && (
        <>
          <h3 className="mt-6 font-semibold text-emerald-900">Mga request ko</h3>
          {mine.length === 0 && <p className="mt-2 text-emerald-800">Wala pa.</p>}
          <ul className="mt-2 flex flex-col gap-3">
            {mine.map((r) => (
              <RequestCard key={r.id} req={r} role="customer" onAction={handleAction} />
            ))}
          </ul>

          <h3 className="mt-8 font-semibold text-emerald-900">Mga request para sa akin</h3>
          {forMe.length === 0 && <p className="mt-2 text-emerald-800">Wala pa.</p>}
          <ul className="mt-2 flex flex-col gap-3">
            {forMe.map((r) => (
              <RequestCard key={r.id} req={r} role="worker" onAction={handleAction} />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}