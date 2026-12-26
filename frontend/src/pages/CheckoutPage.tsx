import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Countdown } from '../components/Countdown'
import { BookingStatusBadge } from '../components/StatusBadge'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatDate, formatMoney, formatTime } from '../lib/format'
import type { BookingResponse, PaymentResponse } from '../types'

const paymentMethods = [
  {
    id: 'pm_card_visa',
    name: 'Visa •••• 4242',
    note: 'Thanh toán mô phỏng thành công',
    accent: 'from-sky-500 to-blue-700',
    icon: 'VISA',
  },
  {
    id: 'pm_card_declined',
    name: 'Thẻ bị từ chối',
    note: 'Mô phỏng ngân hàng từ chối giao dịch',
    accent: 'from-rose-500 to-red-700',
    icon: '!',
  },
  {
    id: 'pm_card_insufficient_funds',
    name: 'Không đủ số dư',
    note: 'Mô phỏng thẻ hết tiền',
    accent: 'from-amber-500 to-orange-700',
    icon: '0đ',
  },
]

export function CheckoutPage() {
  const { id } = useParams()
  const bookingId = Number(id)
  const { isAuthenticated, openAuth } = useAuth()

  const [booking, setBooking] = useState<BookingResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [paymentMethod, setPaymentMethod] = useState('pm_card_visa')
  const [paying, setPaying] = useState(false)
  const [payment, setPayment] = useState<PaymentResponse | null>(null)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [holdExpired, setHoldExpired] = useState(false)
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID())

  const refreshBooking = useCallback(async () => {
    if (!Number.isFinite(bookingId) || !isAuthenticated) return
    try {
      const response = await api.getBooking(bookingId)
      setBooking(response)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail || err.title || 'Không thể tải booking')
      }
    }
  }, [bookingId, isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    if (!Number.isFinite(bookingId)) {
      setError('Booking không hợp lệ')
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    api
      .getBooking(bookingId)
      .then((response) => {
        if (!cancelled) {
          setBooking(response)
          setHoldExpired(new Date(response.expiresAt).getTime() <= Date.now())
        }
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof ApiError ? err.detail || err.title || 'Không thể tải booking' : 'Không thể tải booking')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [bookingId, isAuthenticated])

  useEffect(() => {
    idempotencyKeyRef.current = crypto.randomUUID()
    setPaymentError(null)
  }, [paymentMethod])

  const handlePay = async () => {
    if (!booking || booking.status !== 'PENDING' || holdExpired) return
    setPaying(true)
    setPaymentError(null)
    try {
      const response = await api.payBooking(booking.id, paymentMethod, idempotencyKeyRef.current)
      setPayment(response)
      if (response.status === 'SUCCEEDED') {
        await refreshBooking()
      } else {
        setPaymentError(response.failureReason || 'Thanh toán không thành công. Ghế của bạn vẫn được giữ trong thời gian còn lại.')
        idempotencyKeyRef.current = crypto.randomUUID()
        await refreshBooking()
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          openAuth('login')
        } else {
          setPaymentError(err.detail || err.title || 'Không thể thực hiện thanh toán')
        }
        if (err.status === 409) {
          await refreshBooking()
        }
      } else {
        setPaymentError('Không thể kết nối đến máy chủ thanh toán. Vui lòng thử lại.')
      }
    } finally {
      setPaying(false)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-white text-coral shadow-sm ring-1 ring-stone-200">
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.7">
            <rect x="5" y="10" width="14" height="10" rx="2.5" />
            <path d="M8 10V7.5a4 4 0 0 1 8 0V10" strokeLinecap="round" />
          </svg>
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.22em] text-coral">Thanh toán an toàn</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold text-ink">Đăng nhập để tiếp tục</h1>
        <p className="mt-3 text-sm leading-relaxed text-stone-500">
          Booking của bạn được bảo vệ bằng tài khoản SeatLock. Đăng nhập để xem chi tiết và hoàn tất thanh toán.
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

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="h-[520px] animate-pulse rounded-[28px] bg-white/70" />
          <div className="h-[380px] animate-pulse rounded-[28px] bg-white/70" />
        </div>
      </div>
    )
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-coral">Không tìm thấy booking</p>
        <h1 className="mt-3 font-display text-4xl font-extrabold text-ink">Không thể mở trang thanh toán</h1>
        <p className="mt-3 text-stone-500">{error || 'Booking không tồn tại hoặc không thuộc tài khoản của bạn.'}</p>
        <Link to="/bookings" className="mt-6 inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-coral">
          Xem vé của tôi
        </Link>
      </div>
    )
  }

  const confirmed = booking.status === 'CONFIRMED' || payment?.status === 'SUCCEEDED'
  const canPay = booking.status === 'PENDING' && !holdExpired
  const selectedMethod = paymentMethods.find((method) => method.id === paymentMethod) ?? paymentMethods[0]

  if (confirmed) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-20">
        <div className="overflow-hidden rounded-[36px] border border-emerald-200 bg-white shadow-[0_30px_80px_-40px_rgba(16,185,129,0.35)]">
          <div className="bg-emerald-50 px-6 py-10 text-center sm:px-10">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-200">
              <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="m5 12.5 4.2 4.2L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">Thanh toán thành công</p>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-ink sm:text-4xl">Ghế của bạn đã được xác nhận!</h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-stone-600">
              Booking #{booking.id} cho <strong>{booking.eventName}</strong> đã được xác nhận. Hẹn gặp bạn tại sự kiện!
            </p>
          </div>

          <div className="space-y-5 px-6 py-7 sm:px-10">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-stone-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">Sự kiện</p>
                <p className="mt-1.5 font-semibold text-ink">{booking.eventName}</p>
              </div>
              <div className="rounded-2xl bg-stone-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">Tổng thanh toán</p>
                <p className="mt-1.5 font-semibold text-ink">{formatMoney(booking.totalPrice)}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">Ghế đã xác nhận</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {booking.seats.map((seat) => (
                  <span key={seat.id} className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    {seat.section} · {seat.row}{seat.number}
                  </span>
                ))}
              </div>
            </div>

            {payment && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-stone-50 px-4 py-3 text-xs text-stone-500">
                <span>Mã giao dịch: #{payment.id}</span>
                <span>Thanh toán lúc {formatTime(payment.createdAt)} · {formatDate(payment.createdAt)}</span>
              </div>
            )}

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <Link
                to="/bookings"
                className="flex-1 rounded-2xl bg-ink px-5 py-3.5 text-center text-sm font-semibold text-white transition hover:bg-coral"
              >
                Xem vé của tôi
              </Link>
              <Link
                to="/"
                className="flex-1 rounded-2xl border border-stone-200 bg-white px-5 py-3.5 text-center text-sm font-semibold text-stone-700 transition hover:border-coral hover:text-coral"
              >
                Tiếp tục khám phá
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Link to={`/events/${booking.eventId}`} className="inline-flex items-center gap-2 text-sm font-medium text-stone-500 transition hover:text-ink">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M19 12H5M11 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Quay lại sự kiện
      </Link>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-coral">Thanh toán</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Hoàn tất đặt vé</h1>
        </div>
        <BookingStatusBadge status={booking.status} />
      </div>

      <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <section className="rounded-[28px] border border-stone-200/80 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">Phương thức thanh toán</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-ink">Chọn thẻ mô phỏng</h2>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">Bảo mật</span>
          </div>

          <div className="mt-5 space-y-3">
            {paymentMethods.map((method) => {
              const active = paymentMethod === method.id
              return (
                <label
                  key={method.id}
                  className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition ${
                    active ? 'border-coral bg-coral/5 ring-4 ring-coral/10' : 'border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method.id}
                    checked={active}
                    onChange={() => setPaymentMethod(method.id)}
                    className="sr-only"
                  />
                  <span className={`grid h-11 w-16 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${method.accent} text-xs font-extrabold text-white shadow-sm`}>
                    {method.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{method.name}</span>
                    <span className="mt-0.5 block text-xs text-stone-400">{method.note}</span>
                  </span>
                  <span className={`grid h-5 w-5 place-items-center rounded-full border ${active ? 'border-coral bg-coral' : 'border-stone-300'}`}>
                    {active && <span className="h-2 w-2 rounded-full bg-white" />}
                  </span>
                </label>
              )
            })}
          </div>

          <div className="mt-6 rounded-2xl bg-stone-50 px-4 py-4 text-xs leading-relaxed text-stone-500">
            <p className="font-semibold text-stone-700">Thanh toán được bảo vệ bởi Idempotency-Key</p>
            <p className="mt-1">
              Nếu bạn bấm thanh toán nhiều lần hoặc kết nối bị ngắt, SeatLock không trừ tiền hai lần. Mỗi lần thử lại hợp lệ sẽ dùng một mã chống trùng mới.
            </p>
            <p className="mt-2 font-mono text-[10px] text-stone-400">
              Key hiện tại: {idempotencyKeyRef.current.slice(0, 8)}…
            </p>
          </div>

          {paymentError && (
            <div className="mt-5 rounded-2xl bg-rose-50 px-4 py-3 text-sm leading-relaxed text-rose-700 ring-1 ring-rose-200">
              {paymentError}
            </div>
          )}

          {holdExpired && booking.status === 'PENDING' && (
            <div className="mt-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-800 ring-1 ring-amber-200">
              Thời gian giữ ghế đã hết. Booking sẽ sớm chuyển sang trạng thái hết hạn và ghế được trả lại.
            </div>
          )}

          <button
            type="button"
            onClick={() => void handlePay()}
            disabled={!canPay || paying}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-5 py-4 text-sm font-bold text-white transition hover:bg-coral disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            {paying ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Đang xử lý thanh toán...
              </>
            ) : (
              <>Thanh toán {formatMoney(booking.totalPrice)}</>
            )}
          </button>
          <p className="mt-3 text-center text-xs text-stone-400">
            Đây là thanh toán mô phỏng, không phát sinh giao dịch thật.
          </p>
        </section>

        <aside className="lg:sticky lg:top-24">
          <div className="rounded-[28px] border border-stone-200/80 bg-white p-5 shadow-[0_24px_60px_-36px_rgba(23,23,23,0.45)] sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-400">Booking #{booking.id}</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold leading-tight text-ink">{booking.eventName}</h2>

            <div className="mt-5 rounded-2xl bg-ink p-4 text-white">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/50">Thời gian giữ ghế</p>
                  <p className="mt-1 text-xs text-white/70">Hoàn tất trước khi đồng hồ về 0</p>
                </div>
                <Countdown
                  expiresAt={booking.expiresAt}
                  onExpire={() => {
                    setHoldExpired(true)
                    void refreshBooking()
                  }}
                  className="text-2xl text-white"
                />
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {booking.seats.map((seat) => (
                <div key={seat.id} className="flex items-center justify-between gap-3 rounded-2xl bg-stone-50 px-4 py-3 text-sm">
                  <span className="font-semibold text-ink">
                    {seat.section} · Hàng {seat.row} · Ghế {seat.number}
                  </span>
                  <span className="font-mono text-xs text-stone-500">{formatMoney(seat.price)}</span>
                </div>
              ))}
            </div>

            <div className="mt-5 border-t border-stone-100 pt-4">
              <div className="flex items-center justify-between text-sm text-stone-500">
                <span>Tạm tính</span>
                <span className="font-mono font-semibold text-ink">{formatMoney(booking.totalPrice)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-base font-bold text-ink">
                <span>Tổng cộng</span>
                <span className="font-mono">{formatMoney(booking.totalPrice)}</span>
              </div>
            </div>

            <div className="mt-5 rounded-2xl bg-coral/5 px-4 py-3 text-xs leading-relaxed text-stone-600 ring-1 ring-coral/10">
              <p className="font-semibold text-ink">Đang dùng: {selectedMethod.name}</p>
              <p className="mt-1">Ghế chỉ được xác nhận sau khi thanh toán thành công.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
