import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Category, Worker } from '../types'

const MUNICIPALITIES = ['Legazpi City', 'Daraga', 'Camalig']

function initials(name: string) {
  return name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

export default function Workers() {
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryId, setCategoryId] = useState('')
  const [municipality, setMunicipality] = useState('')
  const [result, setResult] = useState<{ key: string; workers: Worker[]; error: string } | null>(null)

  const key = `${categoryId}|${municipality}`
  const loading = result?.key !== key

  useEffect(() => {
    supabase
      .from('categories')
      .select('id, name, slug')
      .order('id')
      .then(({ data }) => setCategories((data ?? []) as Category[]))
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      let q = supabase
        .from('profiles')
        .select(
          `id, full_name, municipality, barangay,
           worker_details!inner(bio, years_experience, is_verified, avg_rating, review_count),
           worker_services!inner(starting_price, category_id, categories(name, slug))`,
        )
        .order('full_name')
      if (categoryId) q = q.eq('worker_services.category_id', Number(categoryId))
      if (municipality) q = q.eq('municipality', municipality)
      const { data, error } = await q
      if (!cancelled) {
        setResult({ key, workers: (data ?? []) as unknown as Worker[], error: error?.message ?? '' })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [key, categoryId, municipality])

  const select = 'rounded-lg border border-emerald-200 bg-white px-3 py-2'

  return (
    <div className="min-h-screen bg-emerald-50 p-6">
      <Link to="/" className="text-emerald-700 underline">Back</Link>
      <h2 className="mt-4 text-2xl font-bold text-emerald-700">Maghanap ng worker</h2>

      <div className="mt-4 flex flex-wrap gap-3">
        <select className={select} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Lahat ng serbisyo</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select className={select} value={municipality} onChange={(e) => setMunicipality(e.target.value)}>
          <option value="">Lahat ng lugar</option>
          {MUNICIPALITIES.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      {loading && <p className="mt-6 text-emerald-800">Sandali lang...</p>}
      {!loading && result?.error && <p className="mt-6 text-red-600">{result.error}</p>}
      {!loading && !result?.error && result?.workers.length === 0 && (
        <p className="mt-6 text-emerald-800">Walang nahanap. Subukan ang ibang filter.</p>
      )}

      <ul className="mt-6 flex flex-col gap-3">
        {!loading &&
          result?.workers.map((w) => (
            <li key={w.id}>
              <Link
                to={`/workers/${w.id}`}
                className="flex gap-3 rounded-xl bg-white p-4 shadow-sm"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-600 font-bold text-white">
                  {initials(w.full_name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-emerald-900">
                    {w.full_name}
                    {w.worker_details.is_verified && (
                      <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-700">
                        Verified
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-emerald-800">
                    {[w.barangay, w.municipality].filter(Boolean).join(', ')}
                  </p>
                  <p className="mt-1 text-sm text-emerald-900">
                    {w.worker_services
                      .map(
                        (s) =>
                          `${s.categories.name}${s.starting_price != null ? ` from ₱${s.starting_price}` : ''}`,
                      )
                      .join(' · ')}
                  </p>
                  <p className="mt-1 text-sm text-emerald-800">
                    {w.worker_details.review_count > 0
                      ? `★ ${w.worker_details.avg_rating} (${w.worker_details.review_count})`
                      : 'Wala pang review'}
                  </p>
                </div>
              </Link>
            </li>
          ))}
      </ul>
    </div>
  )
}