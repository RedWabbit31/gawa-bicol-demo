import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Worker } from '../types'

export default function WorkerProfile() {
  const { id } = useParams()
  const [result, setResult] = useState<{ id: string; worker: Worker | null; error: string } | null>(null)
  const loading = result?.id !== id

  useEffect(() => {
    if (!id) return
    let cancelled = false
    ;(async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select(
          `id, full_name, municipality, barangay,
           worker_details!inner(bio, years_experience, is_verified, avg_rating, review_count),
           worker_services(starting_price, category_id, categories(name, slug))`,
        )
        .eq('id', id)
        .maybeSingle()
      if (!cancelled) {
        setResult({ id, worker: (data ?? null) as unknown as Worker | null, error: error?.message ?? '' })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id])

  const w = result?.worker

  return (
    <div className="min-h-screen bg-emerald-50 p-6">
      <Link to="/workers" className="text-emerald-700 underline">Bumalik sa listahan</Link>

      {loading && <p className="mt-6 text-emerald-800">Sandali lang...</p>}
      {!loading && result?.error && <p className="mt-6 text-red-600">{result.error}</p>}
      {!loading && !result?.error && !w && <p className="mt-6 text-emerald-800">Hindi nahanap ang worker.</p>}

      {!loading && w && (
        <div className="mt-6 rounded-xl bg-white p-5 shadow-sm">
          <h2 className="text-2xl font-bold text-emerald-900">{w.full_name}</h2>
          <p className="text-emerald-800">
            {[w.barangay, w.municipality].filter(Boolean).join(', ')}
          </p>
          <p className="mt-2 text-sm text-emerald-800">
            {w.worker_details.is_verified ? 'Verified na worker' : 'Hindi pa verified'}
            {w.worker_details.years_experience != null &&
              ` · ${w.worker_details.years_experience} taon na karanasan`}
          </p>
          <p className="mt-1 text-sm text-emerald-800">
            {w.worker_details.review_count > 0
              ? `★ ${w.worker_details.avg_rating} (${w.worker_details.review_count} review)`
              : 'Wala pang review'}
          </p>
          {w.worker_details.bio && <p className="mt-4 text-emerald-900">{w.worker_details.bio}</p>}

          <h3 className="mt-6 font-semibold text-emerald-900">Mga serbisyo</h3>
          <ul className="mt-2 flex flex-col gap-1">
            {w.worker_services.map((s) => (
              <li key={s.category_id} className="flex justify-between text-emerald-900">
                <span>{s.categories.name}</span>
                <span>{s.starting_price != null ? `mula ₱${s.starting_price}` : ''}</span>
              </li>
            ))}
          </ul>

          <Link
            to={`/workers/${w.id}/request`}
            className="mt-6 block w-full rounded-lg bg-emerald-600 px-4 py-2 text-center text-white"
          >
            Mag-request
          </Link>
        </div>
      )}
    </div>
  )
}