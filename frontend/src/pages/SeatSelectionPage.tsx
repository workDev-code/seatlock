import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { SeatMap } from '../components/SeatMap'
import { EventStatusBadge } from '../components/StatusBadge'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatDate, formatMoney, formatTime } from '../lib/format'
import type { EventResponse, SeatResponse } from '../types'

const MAX_SEATS = 10

export function SeatSelectionPage() {
  const { id } = useParams()
  const eventId = Number(id)
  const navigate = useNavigate()
  const { isAuthenticated, openAuth } = useAuth()

  const [event, setEvent] = useState<EventResponse | null>(null)
  const [seats, setSeats] = useState<SeatResponse[]>([])
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const selectedIdsRef = useRef<number[]>([])

  useEffect(() => {
    selectedIdsRef.current = selectedIds
  }, [selectedIds])

  const refreshSeats = useCallback(
    async (silent = true) => {
      if (!Number.isFinite(eventId)) return
      if (!silent) setLoading(true)
      else setRefreshing(true)
      try {
        const response = await api.listSeats(eventId)
        setSeats(response)
      } catch {
        // Keep the current map visible if a background refresh fails.
      } finally {
        if (!silent) setLoading(false)
        else setRefreshing(false)
      }
    },
    [eventId],
  )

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
        setError(err instanceof ApiError ? err.detail || err.title || 'Không thể tải sơ đồ ghế' : 'Không thể tải sơ đồ ghế')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [eventId])

  useEffect(() => {
    if (!Number.isFinite(eventId)) return
    const timer = window.setInterval(() => {
      void refreshSeats(true)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [eventId, refreshSeats])

  useEffect(() => {
    const availableIds = new Set(seats.filter((seat) => seat.status === 'AVAILABLE').map((seat) => seat.id))
    const current = selectedIdsRef.current
    const next = current.filter((seatId) => availableIds.has(seatId))
    if (next.length !== current.length) {
      setSelectedIds(next)
      setError('Một số ghế bạn chọn vừa được người khác giữ. SeatLock đã cập nhật lại lựa chọn.')
    }
  }, [seats])

  const selectedSeats = useMemo(
    () =>
      selectedIds
        .map((seatId) => seats.find((seat) => seat.id === seatId))
        .filter((seat): seat is SeatResponse => Boolean(seat)),
    [selectedIds, seats],
  )

  const totalPrice = useMemo(
    () => selectedSeats.reduce((total, seat) => total + Number(seat.price), 0),
    [selectedSeats],
  )

  const canBook = event?.status === 'ON_SALE'

  const toggleSeat = (seat: SeatResponse) => {
    if (!canBook) return
    if (seat.status !== 'AVAILABLE' && !selectedIds.includes(seat.id)) return
    setError(null)
    if (selectedIds.includes(seat.id)) {
      setSelectedIds((current) => current.filter((seatId) => seatId !== seat.id))
      return
    }
    if (selectedIds.length >= MAX_SEATS) {
      setError(`Mỗi đơn đặt vé tối đa ${MAX_SEATS} ghế.`)
      return
    }
    setSelectedIds((current) => [...current, seat.id])
  }

  const createBooking = useCallback(async () => {
    if (!event || selectedIds.length === 0) return
    setSubmitting(true)
    setError(null)
    try {
      const booking = await api.createBooking(eventId, selectedIds)
      navigate(`/checkout/${booking.id}`)
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          openAuth('login', () => {
            void createBooking()
          })
        } else if (err.status === 409) {
          setError('Ghế bạn chọn vừa được người khác giữ. Đang tải lại sơ đồ ghế...')
          await refreshSeats(true)
        } else {
          setError(err.detail || err.title || 'Không thể giữ ghế. Vui lòng thử lại.')
        }
      } else {
        setError('Không thể giữ ghế. Vui lòng kiểm tra kết nối và thử lại.')
      }
    } finally {
      setSubmitting(false)
    }
  }, [event, eventId, navigate, openAuth, refreshSeats, selectedIds])

  const handleReserve = () => {
    if (selectedIds.length === 0 || !canBook) return
    if (!isAuthenticated) {
      openAuth('login', () => {
        void createBooking()
      })
      return
    }
    void createBooking()
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-24 animate-pulse rounded-3xl bg-white/70" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="h-[520px] animate-pulse rounded-[28px] bg-white/70" />
          <div className="h-[360px] animate-pulse rounded-[28px] bg-white/70" />
        </div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-coral">Không tìm thấy</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-ink">Không thể mở sơ đồ ghế</h1>
        <p className="mt-3 text-stone-500">{error || 'Sự kiện không tồn tại hoặc đã bị hủy.'}</p>
        <Link to="/" className="mt-6 inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-coral">
          Về trang sự kiện
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Link
        to={`/events/${event.id}`}
        className="inline-flex items-center gap-2 text-sm font-medium text-stone-500 transition hover:text-ink"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M19 12H5M11 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Chi tiết sự kiện
      </Link>

      <div className="mt-5 flex flex-col gap-4 rounded-[28px] border border-stone-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <EventStatusBadge status={event.status} />
            <span className="text-xs font-medium text-stone-400">Mã sự kiện #{event.id}</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{event.name}</h1>
          <p className="mt-1 text-sm text-stone-500">
            {event.venueName} · {formatDate(event.startsAt)} · {formatTime(event.startsAt)}
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-center">
          {refreshing && (
            <span className="inline-flex items-center gap-2 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-medium text-stone-500">
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-stone-300 border-t-coral" />
              Đang cập nhật
            </span>
          )}
          <button
            type="button"
            onClick={() => void refreshSeats(false)}
            className="rounded-full border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-600 transition hover:border-coral hover:text-coral"
          >
            Làm mới ghế
          </button>
        </div>
      </div>

      {!canBook && (
        <div className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
          Sự kiện này chưa mở bán hoặc đã kết thúc, nên bạn chưa thể giữ ghế.
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div>
          <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-stone-200/80 bg-white px-4 py-3 text-xs text-stone-500 shadow-sm">
            <span className="font-semibold text-stone-700">Chú thích</span>
            <span className="inline-flex items-center gap-2">
              <span className="h-4 w-4 rounded-md border border-stone-200 bg-white" /> Còn trống
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-4 w-4 rounded-md bg-coral" /> Đang chọn
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-4 w-4 rounded-md border border-amber-200 bg-amber-50" /> Đang giữ
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-4 w-4 rounded-md border border-stone-200 bg-stone-100" /> Đã bán
            </span>
          </div>

          <SeatMap seats={seats} selectedIds={selectedIds} onToggle={toggleSeat} disabled={!canBook} />
        </div>

        <aside className="lg:sticky lg:top-24">
          <div className="rounded-[28px] border border-stone-200/80 bg-white p-5 shadow-[0_24px_60px_-36px_rgba(23,23,23,0.45)] sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">Đơn đặt vé</p>
                <h2 className="mt-1 font-display text-2xl font-extrabold text-ink">Ghế của bạn</h2>
              </div>
              <span className="rounded-full bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-600">
                {selectedIds.length}/{MAX_SEATS}
              </span>
            </div>

            {selectedSeats.length > 0 ? (
              <div className="mt-5 space-y-2">
                {selectedSeats.map((seat) => (
                  <div key={seat.id} className="flex items-center justify-between gap-3 rounded-2xl bg-stone-50 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {seat.section} · Hàng {seat.row} · Ghế {seat.number}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-400">{formatMoney(seat.price)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSeat(seat)}
                      className="grid h-7 w-7 place-items-center rounded-full text-stone-400 transition hover:bg-white hover:text-coral"
                      aria-label={`Bỏ chọn ghế ${seat.section} ${seat.row}${seat.number}`}
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-stone-300 px-4 py-8 text-center">
                <p className="text-sm font-medium text-stone-500">Chưa chọn ghế nào</p>
                <p className="mt-1 text-xs leading-relaxed text-stone-400">
                  Chạm vào ghế còn trống trên sơ đồ để bắt đầu giữ chỗ.
                </p>
              </div>
            )}

            {error && (
              <div className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm leading-relaxed text-rose-700 ring-1 ring-rose-200">
                {error}
              </div>
            )}

            <div className="mt-5 border-t border-stone-100 pt-4">
              <div className="flex items-center justify-between text-sm text-stone-500">
                <span>Tạm tính</span>
                <span className="font-mono font-semibold text-ink">{formatMoney(totalPrice)}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-stone-400">
                Sau khi xác nhận, ghế sẽ được giữ tạm trong 10 phút. Hoàn tất thanh toán trước khi hết giờ để xác nhận vé.
              </p>
              <button
                type="button"
                onClick={handleReserve}
                disabled={selectedIds.length === 0 || submitting || !canBook}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-4 py-3.5 text-sm font-bold text-white transition hover:bg-coral disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Đang giữ ghế...
                  </>
                ) : !isAuthenticated ? (
                  'Đăng nhập để giữ ghế'
                ) : (
                  <>
                    Giữ ghế & thanh toán
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
