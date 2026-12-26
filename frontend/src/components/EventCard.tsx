import { Link } from 'react-router-dom'
import type { EventResponse } from '../types'
import { eventGradient, formatShortDate, formatTime } from '../lib/format'
import { EventStatusBadge } from './StatusBadge'

export function EventCard({ event }: { event: EventResponse }) {
  const date = new Date(event.startsAt)
  const day = new Intl.DateTimeFormat('vi-VN', { day: '2-digit' }).format(date)
  const month = new Intl.DateTimeFormat('vi-VN', { month: 'short' }).format(date)

  return (
    <Link
      to={`/events/${event.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-[28px] border border-stone-200/80 bg-white shadow-[0_18px_50px_-30px_rgba(23,23,23,0.35)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_60px_-30px_rgba(23,23,23,0.45)]"
    >
      <div className="relative h-52 overflow-hidden p-5 text-white" style={{ background: eventGradient(event.id) }}>
        <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
        <div className="absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-black/10" />
        <div className="absolute right-5 top-16 grid rotate-[-8deg] grid-cols-4 gap-1.5 opacity-35">
          {Array.from({ length: 16 }).map((_, index) => (
            <span key={index} className="h-3.5 w-3.5 rounded-[4px] bg-white" />
          ))}
        </div>

        <div className="relative flex items-start justify-between gap-3">
          <div className="rounded-2xl bg-white/95 px-3 py-2 text-center text-ink shadow-sm">
            <div className="font-display text-xl font-extrabold leading-none">{day}</div>
            <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-stone-500">{month}</div>
          </div>
          <EventStatusBadge status={event.status} className="bg-white/90" />
        </div>

        <div className="absolute inset-x-5 bottom-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-white/65">SeatLock presents</p>
          <h3 className="mt-1 line-clamp-2 font-display text-2xl font-extrabold leading-tight">{event.name}</h3>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-sm font-medium text-stone-600">
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-coral" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z" />
            <circle cx="12" cy="10" r="2.2" />
          </svg>
          <span className="truncate">{event.venueName}</span>
        </div>
        <div className="mt-2 flex items-center gap-2 text-sm text-stone-500">
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-stone-400" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5V12l3 2" strokeLinecap="round" />
          </svg>
          <span>
            {formatShortDate(event.startsAt)} · {formatTime(event.startsAt)}
          </span>
        </div>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-stone-500">
          {event.description || 'Một đêm khó quên đang chờ bạn. Chọn ghế ngay để không bỏ lỡ.'}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">Xem sự kiện</span>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-stone-100 text-ink transition group-hover:bg-coral group-hover:text-white">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </div>
    </Link>
  )
}
