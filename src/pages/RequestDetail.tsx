import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth-context'

type Msg = { id: number; sender_id: string; body: string; created_at: string }

type Detail = {
  id: number
  status: string
  description: string
  municipality: string | null
  barangay: string | null
  preferred_date: string | null
  offered_price: number | null
  customer_id: string
  worker_id: string
  customer: { full_name: string }
  worker: { full_name: string }
  categories: { name: string }
}

type Review = { id: number; rating: number; comment: string | null }

const STATUS: Record<string, string> = {
  new: 'Bago',
  accepted: 'Tinanggap',
  declined: 'Tinanggihan',
  cancelled: 'Kinansela',
  done: 'Tapos na',
}

export default function RequestDetail() {
  const { id } = useParams()
  const { user, loading: authLoading } = useAuth()
  const userId = user?.id
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{
    key: string
    detail: Detail | null
    review: Review | null
    error: string
  } | null>(null)
  const [msgState, setMsgState] = useState<{ id: string; items: Msg[] } | null>(null)
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [chatError, setChatError] = useState('')
  const [stars, setStars] = useState(0)
  const [comment, setComment] = useState('')
  const [rateBusy, setRateBusy] = useState(false)
  const [rateError, setRateError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  const key = `${id}|${version}`
  const loading = result?.key !== key
  const messageCount = msgState?.items.length ?? 0

  useEffect(() => {
    if (!id || !userId) return
    let cancelled = false
    ;(async () => {
      const [reqRes, msgRes, revRes] = await Promise.all([
        supabase
          .from('requests')
          .select(
            `id, status, description, municipality, barangay, preferred_date, offered_price,
             customer_id, worker_id,
             customer:profiles!requests_customer_id_fkey(full_name),
             worker:profiles!requests_worker_id_fkey(full_name),
             categories(name)`,
          )
          .eq('id', id)
          .maybeSingle(),
        supabase
          .from('messages')
          .select('id, sender_id, body, created_at')
          .eq('request_id', id)
          .order('created_at', { ascending: true }),
        supabase.from('reviews').select('id, rating, comment').eq('request_id', id).maybeSingle(),
      ])
      if (cancelled) return
      setResult({
        key,
        detail: (reqRes.data ?? null) as unknown as Detail | null,
        review: (revRes.data ?? null) as Review | null,
        error: reqRes.error?.message ?? '',
      })
      setMsgState({ id, items: (msgRes.data ?? []) as Msg[] })
    })()
    return () => {
      cancelled = true
    }
  }, [key, id, userId])

  // Live messages
  useEffect(() => {
    if (!id || !userId) return
    const channel = supabase
      .channel(`messages-${id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `request_id=eq.${id}` },
        (payload) => {
          const m = payload.new as Msg
          setMsgState((prev) =>
            prev && prev.id === id && !prev.items.some((x) => x.id === m.id)
              ? { ...prev, items: [...prev.items, m] }
              : prev,
          )
        },
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [id, userId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messageCount])

  if (authLoading) return <p className="p-6 text-emerald-800">Sandali lang...</p>
  if (!user) return <Navigate to="/login" replace />

  const detail = result?.detail
  const review = result?.review
  const messages = msgState?.id === id ? msgState.items : []
  const isCustomer = detail?.customer_id === user.id
  const chatOpen = !!detail && detail.status !== 'declined' && detail.status !== 'cancelled'
  const otherName = detail ? (isCustomer ? detail.worker.full_name : detail.customer.full_name) : ''

  async function handleSend(e: FormEvent) {
    e.preventDefault()
    const text = body.trim()
    if (!text || !user || !id) return
    setChatError('')
    setSending(true)
    const { data, error } = await supabase
      .from('messages')
      .insert({ request_id: Number(id), sender_id: user.id, body: text })
      .select('id, sender_id, body, created_at')
      .single()
    setSending(false)
    if (error) {
      setChatError(error.message)
      return
    }
    setBody('')
    const m = data as Msg
    setMsgState((prev) =>
      prev && prev.id === id && !prev.items.some((x) => x.id === m.id)
        ? { ...prev, items: [...prev.items, m] }
        : prev,
    )
  }

  async function handleRate(e: FormEvent) {
    e.preventDefault()
    if (!user || !detail) return
    if (stars < 1) {
      setRateError('Pumili ng bituin mula 1 hanggang 5.')
      return
    }
    setRateError('')
    setRateBusy(true)
    const { error } = await supabase.from('reviews').insert({
      request_id: detail.id,
      reviewer_id: user.id,
      worker_id: detail.worker_id,
      rating: stars,
      comment: comment.trim() || null,
    })
    setRateBusy(false)
    if (error) {
      setRateError(error.message)
      return
    }
    setVersion((v) => v + 1)
  }

  const field = 'w-full rounded-lg border border-emerald-200 bg-white px-3 py-2'

  return (
    <div className="min-h-screen bg-emerald-50 p-6">
      <Link to="/requests" className="text-emerald-700 underline">Bumalik sa mga request</Link>

      {loading && <p className="mt-6 text-emerald-800">Sandali lang...</p>}
      {!loading && result?.error && <p className="mt-6 text-red-600">{result.error}</p>}
      {!loading && !result?.error && !detail && (
        <p className="mt-6 text-emerald-800">Hindi nahanap ang request.</p>
      )}

      {!loading && detail && (
        <div className="mx-auto mt-4 max-w-md">
          <div className="rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-emerald-900">
                {detail.categories.name} · {otherName}
              </p>
              <span className="shrink-0 rounded bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700">
                {STATUS[detail.status] ?? detail.status}
              </span>
            </div>
            <p className="mt-1 text-emerald-900">{detail.description}</p>
            <p className="mt-1 text-sm text-emerald-800">
              {[detail.barangay, detail.municipality].filter(Boolean).join(', ')}
              {detail.preferred_date && ` · ${detail.preferred_date}`}
              {detail.offered_price != null && ` · ₱${detail.offered_price}`}
            </p>
          </div>

          <h3 className="mt-6 font-semibold text-emerald-900">Usapan</h3>
          <div className="mt-2 flex max-h-96 flex-col gap-2 overflow-y-auto rounded-xl bg-white p-3 shadow-sm">
            {messages.length === 0 && (
              <p className="text-sm text-emerald-800">Wala pang mensahe.</p>
            )}
            {messages.map((m) => {
              const mine = m.sender_id === user.id
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                      mine ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-900'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                    <p className={`mt-1 text-xs ${mine ? 'text-emerald-100' : 'text-emerald-700'}`}>
                      {new Date(m.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              )
            })}
            <div ref={bottomRef} />
          </div>

          {chatOpen ? (
            <form onSubmit={handleSend} className="mt-3 flex gap-2">
              <input
                className={field}
                placeholder="Mag-type ng mensahe..."
                maxLength={2000}
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
              <button
                type="submit"
                disabled={sending || !body.trim()}
                className="shrink-0 rounded-lg bg-emerald-600 px-4 py-2 text-white disabled:opacity-50"
              >
                Ipadala
              </button>
            </form>
          ) : (
            <p className="mt-3 text-sm text-emerald-800">
              Sarado na ang usapan para sa request na ito.
            </p>
          )}
          {chatError && <p className="mt-2 text-sm text-red-600">{chatError}</p>}

          {detail.status === 'done' && (
            <div className="mt-8">
              <h3 className="font-semibold text-emerald-900">Review</h3>
              {review ? (
                <div className="mt-2 rounded-xl bg-white p-4 shadow-sm">
                  <p className="text-emerald-900">
                    {'★'.repeat(review.rating)}
                    <span className="text-emerald-300">{'★'.repeat(5 - review.rating)}</span>
                  </p>
                  {review.comment && <p className="mt-1 text-emerald-900">{review.comment}</p>}
                </div>
              ) : isCustomer ? (
                <form onSubmit={handleRate} className="mt-2 flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
                  <p className="text-sm text-emerald-800">Kumusta ang serbisyo ni {detail.worker.full_name}?</p>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setStars(n)}
                        aria-label={`${n} bituin`}
                        className={`text-3xl ${n <= stars ? 'text-amber-500' : 'text-emerald-200'}`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                  <textarea
                    className={field}
                    rows={3}
                    maxLength={1000}
                    placeholder="Komento (optional)"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                  {rateError && <p className="text-sm text-red-600">{rateError}</p>}
                  <button
                    type="submit"
                    disabled={rateBusy}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-white disabled:opacity-50"
                  >
                    {rateBusy ? 'Sandali lang...' : 'Ipadala ang review'}
                  </button>
                </form>
              ) : (
                <p className="mt-2 text-sm text-emerald-800">Wala pang review mula sa customer.</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}