import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { EventStatusBadge } from '../components/StatusBadge'
import { api, ApiError } from '../lib/api'
import { eventGradient, formatDate, formatMoney, formatTime } from '../lib/format'
import type { EventResponse, SeatResponse } from '../types'

export function EventDetailPage() {
  const { id } = useParams()
  const eventId = Number(id)
  const [event, setEvent] = useState<EventResponse | null>(null)
  const [seats, setSeats] = useState<SeatResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!Number.isFinite(eventId)) {
      setError('Sự kiện không hợp lệ')
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    Promise.all([api.getEvent(eventId), api.listSeats(eventId)])
      .then(([eventResponse, seatResponse]) => {
        if (cancelled) return
        setEvent(eventResponse)
        setSeats(seatResponse)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof ApiError ? err.detail || err.title || 'Không thể tải sự kiện' : 'Không thể tải sự kiện')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [eventId])

  const summary = useMemo(() => {
    const available = seats.filter((seat) => seat.status === 'AVAILABLE')
    const sections = new Map<string, { available: number; total: number; minPrice: number }>()
    for (const seat of seats) {
      const current = sections.get(seat.section) ?? { available: 0, total: 0, minPrice: seat.price }
      current.total += 1
      if (seat.status === 'AVAILABLE') current.available += 1
      current.minPrice = Math.min(current.minPrice, seat.price)
      sections.set(seat.section, current)
    }
    return {
      available: available.length,
      held: seats.filter((seat) => seat.status === 'HELD').length,
      booked: seats.filter((seat) => seat.status === 'BOOKED').length,
      minPrice: available.length > 0 ? Math.min(...available.map((seat) => seat.price)) : null,
      sections: Array.from(sections.entries()).sort(([a], [b]) => a.localeCompare(b, 'vi', { numeric: true })),
    }
  }, [seats])

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-[420px] animate-pulse rounded-[32px] bg-white/70 ring-1 ring-stone-200/70" />
      </div>
    )
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-coral">Không tìm thấy</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-ink">Sự kiện này không còn tồn tại</h1>
        <p className="mt-3 text-stone-500">{error || 'Có thể sự kiện đã bị hủy hoặc đường dẫn không đúng.'}</p>
        <Link to="/" className="mt-6 inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-coral">
          Về trang sự kiện
        </Link>
      </div>
    )
  }

  const canBook = event.status === 'ON_SALE'

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-stone-500 transition hover:text-ink">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M19 12H5M11 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Tất cả sự kiện
      </Link>

      <section className="relative mt-5 overflow-hidden rounded-[36px] p-6 text-white shadow-[0_30px_80px_-40px_rgba(23,23,23,0.6)] sm:p-10 lg:p-14" style={{ background: eventGradient(event.id) }}>
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10" />
        <div className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-black/10" />
        <div className="relative grid grid-cols-1 gap-10 lg:grid-cols-[1fr_320px] lg:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <EventStatusBadge status={event.status} className="bg-white/90" />
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/80 ring-1 ring-white/15">
                {event.venueName}
              </span>
            </div>
            <h1 className="mt-5 max-w-3xl font-display text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-5xl lg:text-6xl">
              {event.name}
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
              {event.description || 'Một trải nghiệm đáng nhớ đang chờ bạn. Chọn ghế ngay hôm nay để giữ chỗ tốt nhất.'}
            </p>
            <div className="mt-7 flex flex-wrap gap-3 text-sm font-medium">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 ring-1 ring-white/15">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="4" y="5.5" width="16" height="14" rx="2.5" />
                  <path d="M8 3.5v4M16 3.5v4M4 10h16" strokeLinecap="round" />
                </svg>
                {formatDate(event.startsAt)}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 ring-1 ring-white/15">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="8.5" />
                  <path d="M12 7.5V12l3 2" strokeLinecap="round" />
                </svg>
                {formatTime(event.startsAt)}
              </span>
            </div>
          </div>

          <div className="rounded-[28px] border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/55">Giá vé từ</p>
            <p className="mt-2 font-display text-3xl font-extrabold">
              {summary.minPrice !== null ? formatMoney(summary.minPrice) : 'Chưa có giá'}
            </p>
            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl bg-white/10 px-2 py-3">
                <p className="font-display text-xl font-extrabold">{summary.available}</p>
                <p className="mt-0.5 text-[10px] text-white/60">Còn trống</p>
              </div>
              <div className="rounded-2xl bg-white/10 px-2 py-3">
                <p className="font-display text-xl font-extrabold">{summary.held}</p>
                <p className="mt-0.5 text-[10px] text-white/60">Đang giữ</p>
              </div>
              <div className="rounded-2xl bg-white/10 px-2 py-3">
                <p className="font-display text-xl font-extrabold">{summary.booked}</p>
                <p className="mt-0.5 text-[10px] text-white/60">Đã bán</p>
              </div>
            </div>
            {canBook ? (
              <Link
                to={`/events/${event.id}/seats`}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3.5 text-sm font-bold text-ink transition hover:bg-coral hover:text-white"
              >
                Chọn ghế ngay
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            ) : (
              <div className="mt-5 rounded-2xl bg-black/20 px-4 py-3 text-center text-sm font-semibold text-white/75">
                Sự kiện chưa mở bán hoặc đã kết thúc
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <section className="rounded-[28px] border border-stone-200/80 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-coral">Thông tin sự kiện</p>
          <h2 className="mt-2 font-display text-2xl font-extrabold text-ink">Về đêm diễn này</h2>
          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-stone-600">
            {event.description || 'Thông tin chi tiết của sự kiện sẽ được cập nhật sớm.'}
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-stone-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">Thời gian</p>
              <p className="mt-2 text-sm font-semibold text-ink">{formatDate(event.startsAt)}</p>
              <p className="mt-0.5 text-sm text-stone-500">{formatTime(event.startsAt)}</p>
            </div>
            <div className="rounded-2xl bg-stone-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">Địa điểm</p>
              <p className="mt-2 text-sm font-semibold text-ink">{event.venueName}</p>
              <p className="mt-0.5 text-sm text-stone-500">Xem sơ đồ ghế để chọn vị trí phù hợp</p>
            </div>
          </div>
        </section>

        <aside className="space-y-5">
          <div className="rounded-[28px] border border-stone-200/80 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">Sơ đồ ghế</p>
                <h2 className="mt-1 font-display text-xl font-extrabold text-ink">Các khu vực</h2>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                {summary.available} trống
              </span>
            </div>

            {summary.sections.length > 0 ? (
              <div className="mt-5 space-y-3">
                {summary.sections.map(([section, info]) => (
                  <div key={section} className="rounded-2xl bg-stone-50 px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-ink">{section}</span>
                      <span className="text-xs font-medium text-stone-500">{formatMoney(info.minPrice)}</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-200">
                      <div
                        className="h-full rounded-full bg-coral transition-all"
                        style={{ width: `${info.total > 0 ? (info.available / info.total) * 100 : 0}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-stone-400">
                      {info.available}/{info.total} ghế còn trống
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-2xl bg-stone-50 px-4 py-4 text-sm text-stone-500">
                Sơ đồ ghế chưa được tạo cho sự kiện này.
              </p>
            )}
          </div>

          <div className="rounded-[28px] border border-coral/20 bg-coral/5 p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-coral">Cam kết SeatLock</p>
            <ul className="mt-3 space-y-2.5 text-sm text-stone-600">
              <li className="flex gap-2">
                <span className="text-coral">✓</span> Ghế được giữ tạm trong 10 phút
              </li>
              <li className="flex gap-2">
                <span className="text-coral">✓</span> Không bán trùng dù có nhiều người cùng chọn
              </li>
              <li className="flex gap-2">
                <span className="text-coral">✓</span> Thanh toán chống trừ tiền hai lần
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
