import type { BookingStatus, EventStatus } from '../types'
import { bookingStatusLabel, eventStatusLabel } from '../lib/format'

const eventStyles: Record<EventStatus, string> = {
  ON_SALE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  DRAFT: 'bg-amber-50 text-amber-700 ring-amber-200',
  CANCELLED: 'bg-rose-50 text-rose-700 ring-rose-200',
  FINISHED: 'bg-stone-100 text-stone-600 ring-stone-200',
}

const bookingStyles: Record<BookingStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  CONFIRMED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  EXPIRED: 'bg-stone-100 text-stone-600 ring-stone-200',
  CANCELLED: 'bg-rose-50 text-rose-700 ring-rose-200',
}

export function EventStatusBadge({
  status,
  className = '',
}: {
  status: EventStatus
  className?: string
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${eventStyles[status]} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {eventStatusLabel(status)}
    </span>
  )
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${bookingStyles[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {bookingStatusLabel(status)}
    </span>
  )
}
