import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { EventCard } from '../components/EventCard'
import { api, ApiError } from '../lib/api'
import type { EventResponse, VenueResponse } from '../types'

type Filter = 'ALL' | 'ON_SALE' | 'UPCOMING'

export function HomePage() {
  const [events, setEvents] = useState<EventResponse[]>([])
  const [venues, setVenues] = useState<VenueResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('ALL')

  const load = () => {
    setLoading(true)
    setError(null)
    Promise.all([api.listEvents(), api.listVenues()])
      .then(([eventPage, venuePage]) => {
        setEvents(eventPage.content)
        setVenues(venuePage.content)
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.detail || err.title || 'Không thể tải sự kiện' : 'Không thể tải sự kiện')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const venueCity = useMemo(() => new Map(venues.map((venue) => [venue.id, venue.city])), [venues])

  const filteredEvents = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return events.filter((event) => {
      if (filter === 'ON_SALE' && event.status !== 'ON_SALE') return false
      if (filter === 'UPCOMING' && new Date(event.startsAt).getTime() < Date.now()) return false
      if (!normalizedQuery) return true
      const haystack = `${event.name} ${event.venueName} ${venueCity.get(event.venueId) ?? ''}`.toLowerCase()
      return haystack.includes(normalizedQuery)
    })
  }, [events, filter, query, venueCity])

  const onSaleCount = events.filter((event) => event.status === 'ON_SALE').length

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-coral/10 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-emerald-200/30 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:pb-24 lg:pt-20">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white/80 px-3 py-1.5 text-xs font-semibold text-stone-600 shadow-sm backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-coral" />
              {onSaleCount > 0 ? `${onSaleCount} sự kiện đang mở bán` : 'Sẵn sàng cho sự kiện tiếp theo'}
            </div>
            <h1 className="mt-5 max-w-2xl font-display text-5xl font-extrabold leading-[1.02] tracking-tight text-ink sm:text-6xl lg:text-7xl">
              Chỗ ngồi tốt.
              <span className="block text-coral">Không bán hai lần.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
              SeatLock giữ ghế tạm thời, khóa an toàn và xác nhận thanh toán idempotent — để bạn yên tâm chọn đúng chỗ ngồi, ngay cả khi hàng nghìn người cùng tranh vé.
            </p>

            <form
              className="mt-8 flex max-w-xl flex-col gap-2 rounded-[22px] border border-stone-200 bg-white p-2 shadow-[0_18px_50px_-28px_rgba(23,23,23,0.35)] sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault()
                document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              <label className="flex flex-1 items-center gap-2 rounded-2xl px-3 py-2.5 text-sm text-stone-500">
                <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-stone-400" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-4-4" strokeLinecap="round" />
                </svg>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Tìm tên sự kiện, địa điểm..."
                  className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-stone-400"
                />
              </label>
              <button
                type="submit"
                className="rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-coral"
              >
                Tìm sự kiện
              </button>
            </form>

            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-stone-500">
              <span className="inline-flex items-center gap-2">
                <span className="text-coral">✓</span> Giữ ghế 10 phút
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="text-coral">✓</span> Khóa chống bán trùng
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="text-coral">✓</span> Thanh toán an toàn
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[540px]">
            <div className="absolute -left-6 top-8 h-24 w-24 rounded-full bg-coral/20 blur-2xl" />
            <div className="relative rotate-1 rounded-[32px] border border-stone-200 bg-white p-4 shadow-[0_30px_80px_-32px_rgba(23,23,23,0.45)] sm:p-5">
              <div className="flex items-center justify-between rounded-2xl bg-ink px-4 py-3 text-white">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/50">Sự kiện nổi bật</p>
                  <p className="font-display text-sm font-bold">Neon Nights · Live</p>
                </div>
                <span className="rounded-full bg-coral px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide">On sale</span>
              </div>

              <div className="mt-4 rounded-[24px] bg-stone-50 p-4 sm:p-5">
                <div className="mx-auto mb-5 w-fit rounded-full bg-stone-200/70 px-4 py-1 text-[10px] font-bold uppercase tracking-[0.28em] text-stone-500">
                  Sân khấu
                </div>
                <div className="space-y-2">
                  {Array.from({ length: 5 }).map((_, rowIndex) => (
                    <div key={rowIndex} className="flex items-center gap-2">
                      <span className="w-4 text-right text-[10px] font-bold text-stone-400">
                        {String.fromCharCode(65 + rowIndex)}
                      </span>
                      <div className="grid flex-1 grid-cols-8 gap-1.5">
                        {Array.from({ length: 8 }).map((_, seatIndex) => {
                          const selected = (rowIndex === 2 && seatIndex === 3) || (rowIndex === 2 && seatIndex === 4)
                          const held = (rowIndex === 0 && seatIndex === 6) || (rowIndex === 3 && seatIndex === 1)
                          const booked = (rowIndex === 1 && seatIndex === 2) || (rowIndex === 4 && seatIndex === 5)
                          return (
                            <span
                              key={seatIndex}
                              className={`aspect-square rounded-md border ${
                                selected
                                  ? 'border-coral bg-coral shadow-[0_6px_12px_-6px_rgba(242,92,42,0.9)]'
                                  : held
                                    ? 'border-amber-200 bg-amber-100'
                                    : booked
                                      ? 'border-stone-200 bg-stone-200'
                                      : 'border-stone-200 bg-white'
                              }`}
                            />
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400">Đang giữ ghế</p>
                  <p className="mt-0.5 font-display text-lg font-extrabold text-ink">C4 · C5</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400">Còn lại</p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-coral">09:42</p>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-6 -right-3 rotate-[-4deg] rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-xl sm:-right-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-400">Xác nhận an toàn</p>
              <p className="mt-1 text-sm font-bold text-ink">Không bán trùng</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-stone-200/70 bg-white/50">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-8 sm:grid-cols-3 sm:px-6 lg:px-8">
          {[
            { value: '10 phút', label: 'Giữ ghế tạm thời', note: 'Redis TTL tự động hết hạn' },
            { value: '0', label: 'Ghế bán trùng', note: 'Khóa lạc quan & bi quan' },
            { value: '1 lần', label: 'Thanh toán duy nhất', note: 'Idempotency-Key chống double charge' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-3xl border border-stone-200/70 bg-white px-5 py-4 shadow-sm">
              <p className="font-display text-2xl font-extrabold text-ink">{stat.value}</p>
              <p className="mt-0.5 text-sm font-semibold text-stone-700">{stat.label}</p>
              <p className="mt-1 text-xs text-stone-400">{stat.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="events" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-coral">Khám phá</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Sự kiện đang chờ bạn
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-500">
              Chọn một sự kiện, xem sơ đồ ghế theo thời gian thực và giữ chỗ trước khi hết.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-full border border-stone-200 bg-white p-1 shadow-sm">
            {[
              { id: 'ALL', label: 'Tất cả' },
              { id: 'ON_SALE', label: 'Đang mở bán' },
              { id: 'UPCOMING', label: 'Sắp diễn ra' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id as Filter)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  filter === item.id ? 'bg-ink text-white' : 'text-stone-500 hover:bg-stone-100 hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200">
            <span>{error}</span>
            <button type="button" onClick={load} className="font-semibold underline underline-offset-2">
              Thử lại
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-[420px] animate-pulse rounded-[28px] bg-white/70 ring-1 ring-stone-200/70" />
            ))}
          </div>
        ) : filteredEvents.length > 0 ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-[28px] border border-dashed border-stone-300 bg-white/70 px-6 py-16 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-stone-100 text-stone-400">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M5 7.5h14v11H5zM8 7.5V5h8v2.5M8 12h8M8 15h5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h3 className="mt-4 font-display text-xl font-bold text-ink">
              {events.length === 0 ? 'Chưa có sự kiện nào' : 'Không tìm thấy sự kiện phù hợp'}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-500">
              {events.length === 0
                ? 'Hãy tạo dữ liệu mẫu để bắt đầu trải nghiệm giao diện đặt vé.'
                : 'Thử đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái.'}
            </p>
            {events.length === 0 && (
              <div className="mx-auto mt-5 w-fit rounded-2xl bg-ink px-4 py-3 font-mono text-xs text-white">
                python3 scripts/seed_demo.py
              </div>
            )}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-[32px] bg-ink px-6 py-10 text-white sm:px-10 lg:px-14 lg:py-14">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-coral">Cách SeatLock hoạt động</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
                Từ chọn ghế đến xác nhận, chỉ trong vài bước.
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/60">
                Mỗi ghế được kiểm tra và khóa ở tầng dữ liệu. Nếu hai người cùng chọn một ghế, chỉ một người thắng — người còn lại nhận thông báo ngay lập tức.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { step: '01', title: 'Chọn sự kiện', note: 'Xem lịch, địa điểm và tình trạng vé.' },
                { step: '02', title: 'Chọn ghế', note: 'Sơ đồ ghế cập nhật theo thời gian thực.' },
                { step: '03', title: 'Thanh toán', note: 'Giữ ghế có đồng hồ và chống trừ tiền trùng.' },
              ].map((item) => (
                <div key={item.step} className="rounded-3xl border border-white/10 bg-white/5 p-4">
                  <span className="font-mono text-xs font-bold text-coral">{item.step}</span>
                  <h3 className="mt-3 font-display text-base font-bold">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/55">{item.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
