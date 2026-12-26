import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Countdown } from '../components/Countdown'
import { BookingStatusBadge } from '../components/StatusBadge'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatDateTime, formatMoney, isPast } from '../lib/format'
import type { BookingResponse } from '../types'

export function BookingsPage() {
  const { isAuthenticated, openAuth } = useAuth()
  const [bookings, setBookings] = useState<BookingResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cancellingId, setCancellingId] = useState<number | null>(null)

  const load = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const response = await api.listMyBookings()
      setBookings(response.content)
    } catch (err) {
      setError(err instanceof ApiError ? err.detail || err.title || 'Không thể tải danh sách vé' : 'Không thể tải danh sách vé')
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    void load()
  }, [load])

  const handleCancel = async (bookingId: number) => {
    setCancellingId(bookingId)
    setError(null)
    try {
      const updated = await api.cancelBooking(bookingId)
      setBookings((current) => current.map((booking) => (booking.id === bookingId ? updated : booking)))
    } catch (err) {
      setError(err instanceof ApiError ? err.detail || err.title || 'Không thể hủy booking' : 'Không thể hủy booking')
    } finally {
      setCancellingId(null)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white text-coral shadow-sm ring-1 ring-stone-200">
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M7 7.5h10a2 2 0 0 1 2 2v1.2a2.3 2.3 0 0 0 0 4.6v1.2a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-1.2a2.3 2.3 0 0 0 0-4.6V9.5a2 2 0 0 1 2-2Z" />
            <path d="M9.5 9v6M14.5 9v6" strokeLinecap="round" />
          </svg>
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.22em] text-coral">Vé của tôi</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold text-ink">Đăng nhập để xem vé</h1>
        <p className="mt-3 text-sm leading-relaxed text-stone-500">
          Các booking và vé đã xác nhận của bạn được lưu an toàn trong tài khoản SeatLock.
        </p>
        <button
          type="button"
          onClick={() => openAuth('login')}
          className="mt-6 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-coral"
        >
          Đăng nhập
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-coral">Tài khoản của bạn</p>
          <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-ink">Vé của tôi</h1>
          <p className="mt-2 text-sm text-stone-500">Theo dõi booking đang giữ ghế, thanh toán hoặc hủy vé.</p>
        </div>
        <Link
          to="/"
          className="inline-flex w-fit items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:border-coral hover:text-coral"
        >
          Khám phá thêm
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>

      {error && (
        <div className="mt-6 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-48 animate-pulse rounded-[28px] bg-white/70 ring-1 ring-stone-200/70" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-8 rounded-[28px] border border-dashed border-stone-300 bg-white/70 px-6 py-16 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-stone-100 text-stone-400">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M7 7.5h10a2 2 0 0 1 2 2v1.2a2.3 2.3 0 0 0 0 4.6v1.2a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-1.2a2.3 2.3 0 0 0 0-4.6V9.5a2 2 0 0 1 2-2Z" />
              <path d="M9.5 9v6M14.5 9v6" strokeLinecap="round" />
            </svg>
          </div>
          <h2 className="mt-4 font-display text-xl font-extrabold text-ink">Bạn chưa có vé nào</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-500">
            Hãy chọn một sự kiện đang mở bán, giữ ghế yêu thích và hoàn tất thanh toán để nhận vé.
          </p>
          <Link to="/" className="mt-5 inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-coral">
            Xem sự kiện
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {bookings.map((booking) => {
            const expired = booking.status === 'PENDING' && isPast(booking.expiresAt)
            const canPay = booking.status === 'PENDING' && !expired
            return (
              <article key={booking.id} className="overflow-hidden rounded-[28px] border border-stone-200/80 bg-white shadow-sm">
                <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <BookingStatusBadge status={booking.status} />
                      <span className="text-xs font-medium text-stone-400">Booking #{booking.id}</span>
                    </div>
                    <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight text-ink">{booking.eventName}</h2>
                    <p className="mt-1 text-xs text-stone-400">Đặt lúc {formatDateTime(booking.createdAt)}</p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {booking.seats.map((seat) => (
                        <span key={seat.id} className="rounded-full bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700">
                          {seat.section} · Hàng {seat.row} · Ghế {seat.number}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col gap-3 lg:items-end">
                    <div className="lg:text-right">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">Tổng tiền</p>
                      <p className="mt-1 font-mono text-xl font-bold text-ink">{formatMoney(booking.totalPrice)}</p>
                    </div>

                    {booking.status === 'PENDING' && (
                      <div className="flex items-center gap-2 text-xs text-stone-500 lg:justify-end">
                        {expired ? (
                          <span className="font-semibold text-rose-600">Đã hết thời gian giữ ghế</span>
                        ) : (
                          <>
                            <span>Còn lại</span>
                            <Countdown
                              expiresAt={booking.expiresAt}
                              onExpire={() => void load()}
                              className="text-base text-coral"
                            />
                          </>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 lg:justify-end">
                      {canPay && (
                        <Link
                          to={`/checkout/${booking.id}`}
                          className="rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-coral"
                        >
                          Thanh toán
                        </Link>
                      )}
                      {booking.status === 'CONFIRMED' && (
                        <Link
                          to={`/checkout/${booking.id}`}
                          className="rounded-full bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                        >
                          Xem chi tiết
                        </Link>
                      )}
                      {canPay && (
                        <button
                          type="button"
                          onClick={() => void handleCancel(booking.id)}
                          disabled={cancellingId === booking.id}
                          className="rounded-full border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-600 transition hover:border-rose-300 hover:text-rose-600 disabled:opacity-50"
                        >
                          {cancellingId === booking.id ? 'Đang hủy...' : 'Hủy'}
                        </button>
                      )}
                      {booking.status === 'EXPIRED' && (
                        <Link
                          to={`/events/${booking.eventId}`}
                          className="rounded-full border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-600 transition hover:border-coral hover:text-coral"
                        >
                          Chọn lại ghế
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
