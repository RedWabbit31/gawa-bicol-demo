import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'
import type { Category } from '../types'

const MUNICIPALITIES = ['Legazpi City', 'Daraga', 'Camalig']

export default function WorkerSetup() {
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const userId = user?.id
  const [categories, setCategories] = useState<Category[]>([])
  const [ready, setReady] = useState(false)
  const [hasDetails, setHasDetails] = useState(false)
  const [fullName, setFullName] = useState('')
  const [municipality, setMunicipality] = useState('')
  const [barangay, setBarangay] = useState('')
  const [bio, setBio] = useState('')
  const [years, setYears] = useState('')
  const [prices, setPrices] = useState<Record<number, string>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    ;(async () => {
      const [cats, prof, det, svc] = await Promise.all([
        supabase.from('categories').select('id, name, slug').order('id'),
        supabase
          .from('profiles')
          .select('full_name, municipality, barangay')
          .eq('id', userId)
          .maybeSingle(),
        supabase
          .from('worker_details')
          .select('bio, years_experience')
          .eq('profile_id', userId)
          .maybeSingle(),
        supabase.from('worker_services').select('category_id, starting_price').eq('worker_id', userId),
      ])
      if (cancelled) return
      setCategories((cats.data ?? []) as Category[])
      setFullName(prof.data?.full_name ?? '')
      setMunicipality(prof.data?.municipality ?? '')
      setBarangay(prof.data?.barangay ?? '')
      setHasDetails(!!det.data)
      setBio(det.data?.bio ?? '')
      setYears(det.data?.years_experience != null ? String(det.data.years_experience) : '')
      const p: Record<number, string> = {}
      for (const s of svc.data ?? []) {
        p[s.category_id] = s.starting_price != null ? String(s.starting_price) : ''
      }
      setPrices(p)
      setReady(true)
    })()
    return () => {
      cancelled = true
    }
  }, [userId])

  if (authLoading) return <p className="p-6 text-emerald-800">Sandali lang...</p>
  if (!user) return <Navigate to="/login" replace />

  function toggle(id: number) {
    setPrices((prev) => {
      const next = { ...prev }
      if (id in next) delete next[id]
      else next[id] = ''
      return next
    })
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    setError('')
    const ids = Object.keys(prices).map(Number)
    if (ids.length === 0) {
      setError('Pumili ng kahit isang serbisyo.')
      return
    }
    setBusy(true)

    // 1. Profile
    const profileRes = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        municipality,
        barangay: barangay.trim() || null,
        role: 'both',
      })
      .eq('id', user.id)
    if (profileRes.error) {
      setBusy(false)
      setError(profileRes.error.message)
      return
    }

    // 2. Worker details
    const details = {
      bio: bio.trim() || null,
      years_experience: years === '' ? null : Number(years),
    }
    const detailsRes = hasDetails
      ? await supabase.from('worker_details').update(details).eq('profile_id', user.id)
      : await supabase.from('worker_details').insert({ profile_id: user.id, ...details })
    if (detailsRes.error) {
      setBusy(false)
      setError(detailsRes.error.message)
      return
    }
    setHasDetails(true)

    // 3. Remove services that were unticked
    const delRes = await supabase
      .from('worker_services')
      .delete()
      .eq('worker_id', user.id)
      .not('category_id', 'in', `(${ids.join(',')})`)
    if (delRes.error) {
      setBusy(false)
      setError(delRes.error.message)
      return
    }

    // 4. Add or update the ticked services
    const rows = ids.map((id) => ({
      worker_id: user.id,
      category_id: id,
      starting_price: prices[id] === '' ? null : Number(prices[id]),
    }))
    const svcRes = await supabase
      .from('worker_services')
      .upsert(rows, { onConflict: 'worker_id,category_id' })
    setBusy(false)
    if (svcRes.error) {
      setError(svcRes.error.message)
      return
    }

    navigate(`/workers/${user.id}`)
  }

  const field = 'w-full rounded-lg border border-emerald-200 bg-white px-3 py-2'

  return (
    <div className="min-h-screen bg-emerald-50 p-6">
      <Link to="/" className="text-emerald-700 underline">Back</Link>

      {!ready && <p className="mt-6 text-emerald-800">Sandali lang...</p>}

      {ready && (
        <form onSubmit={handleSubmit} className="mx-auto mt-6 flex max-w-sm flex-col gap-3">
          <h2 className="text-2xl font-bold text-emerald-700">Worker profile ko</h2>
          <p className="text-sm text-emerald-800">
            Ito ang makikita ng mga customer kapag naghahanap sila ng worker.
          </p>

          <input
            className={field}
            placeholder="Buong pangalan"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />

          <select
            className={field}
            value={municipality}
            onChange={(e) => setMunicipality(e.target.value)}
            required
          >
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

          <textarea
            className={field}
            rows={4}
            maxLength={500}
            placeholder="Maikling paglalarawan ng ginagawa mo"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />

          <input
            className={field}
            type="number"
            min={0}
            max={60}
            placeholder="Ilang taon na ang karanasan mo?"
            value={years}
            onChange={(e) => setYears(e.target.value)}
          />

          <h3 className="mt-2 font-semibold text-emerald-900">Mga serbisyo at panimulang presyo</h3>
          <ul className="flex flex-col gap-2">
            {categories.map((c) => {
              const checked = c.id in prices
              return (
                <li key={c.id} className="flex items-center gap-3 rounded-lg bg-white p-3">
                  <input
                    id={`cat-${c.id}`}
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(c.id)}
                    className="h-5 w-5"
                  />
                  <label htmlFor={`cat-${c.id}`} className="flex-1 text-emerald-900">
                    {c.name}
                  </label>
                  {checked && (
                    <input
                      type="number"
                      min={0}
                      placeholder="₱"
                      value={prices[c.id]}
                      onChange={(e) => setPrices((prev) => ({ ...prev, [c.id]: e.target.value }))}
                      className="w-24 rounded-lg border border-emerald-200 px-2 py-1"
                    />
                  )}
                </li>
              )
            })}
          </ul>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-white disabled:opacity-50"
          >
            {busy ? 'Sandali lang...' : 'I-save ang profile'}
          </button>
        </form>
      )}
    </div>
  )
}