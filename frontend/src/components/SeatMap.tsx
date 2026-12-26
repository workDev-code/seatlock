import { useMemo } from 'react'
import type { SeatResponse } from '../types'
import { formatMoney, rowLabelIndex, seatStatusLabel } from '../lib/format'

interface SeatMapProps {
  seats: SeatResponse[]
  selectedIds: number[]
  onToggle: (seat: SeatResponse) => void
  disabled?: boolean
}

interface RowGroup {
  row: string
  seats: SeatResponse[]
}

interface SectionGroup {
  section: string
  rows: RowGroup[]
  maxSeats: number
  minPrice: number
  maxPrice: number
}

function groupSeats(seats: SeatResponse[]): SectionGroup[] {
  const sections = new Map<string, Map<string, SeatResponse[]>>()
  for (const seat of seats) {
    if (!sections.has(seat.section)) sections.set(seat.section, new Map())
    const rows = sections.get(seat.section)!
    if (!rows.has(seat.row)) rows.set(seat.row, [])
    rows.get(seat.row)!.push(seat)
  }

  return Array.from(sections.entries())
    .map(([section, rows]) => {
      const rowGroups = Array.from(rows.entries())
        .sort(([a], [b]) => rowLabelIndex(a) - rowLabelIndex(b))
        .map(([row, rowSeats]) => ({
          row,
          seats: [...rowSeats].sort((a, b) => a.number - b.number),
        }))
      const sectionSeats = rowGroups.flatMap((row) => row.seats)
      return {
        section,
        rows: rowGroups,
        maxSeats: Math.max(...rowGroups.map((row) => row.seats.length)),
        minPrice: Math.min(...sectionSeats.map((seat) => seat.price)),
        maxPrice: Math.max(...sectionSeats.map((seat) => seat.price)),
      }
    })
    .sort((a, b) => a.section.localeCompare(b.section, 'vi', { numeric: true }))
}

export function SeatMap({ seats, selectedIds, onToggle, disabled = false }: SeatMapProps) {
  const selected = useMemo(() => new Set(selectedIds), [selectedIds])
  const sections = useMemo(() => groupSeats(seats), [seats])

  if (sections.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-stone-300 bg-white/70 px-6 py-16 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-stone-100 text-stone-400">
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M4 11h16v6H4zM7 17v2M17 17v2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h3 className="mt-4 font-display text-lg font-bold text-ink">Sự kiện chưa có sơ đồ ghế</h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-stone-500">
          Quản trị viên cần tạo sơ đồ ghế cho sự kiện trước khi mở bán.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {sections.map((section) => (
        <section key={section.section} className="overflow-hidden rounded-[28px] border border-stone-200/80 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4 sm:px-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-400">Khu vực</p>
              <h3 className="font-display text-xl font-extrabold text-ink">{section.section}</h3>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-ink">
                {section.minPrice === section.maxPrice
                  ? formatMoney(section.minPrice)
                  : `${formatMoney(section.minPrice)} – ${formatMoney(section.maxPrice)}`}
              </p>
              <p className="text-xs text-stone-400">{section.rows.reduce((total, row) => total + row.seats.length, 0)} ghế</p>
            </div>
          </div>

          <div className="overflow-x-auto px-4 py-5 sm:px-6">
            <div className="mx-auto mb-6 w-fit rounded-full bg-stone-100 px-5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.3em] text-stone-500">
              Sân khấu
            </div>
            <div className="min-w-[420px] space-y-2.5">
              {section.rows.map((row) => (
                <div key={row.row} className="flex items-center gap-3">
                  <span className="w-6 shrink-0 text-right text-[11px] font-bold text-stone-400">{row.row}</span>
                  <div
                    className="grid flex-1 gap-1.5"
                    style={{ gridTemplateColumns: `repeat(${section.maxSeats}, minmax(0, 1fr))` }}
                  >
                    {row.seats.map((seat) => {
                      const isSelected = selected.has(seat.id)
                      const isAvailable = seat.status === 'AVAILABLE'
                      const seatDisabled = disabled || (!isAvailable && !isSelected)
                      const classes = isSelected
                        ? 'border-coral bg-coral text-white shadow-[0_8px_18px_-8px_rgba(242,92,42,0.8)]'
                        : seat.status === 'AVAILABLE'
                          ? 'border-stone-200 bg-white text-stone-600 hover:-translate-y-0.5 hover:border-coral hover:text-coral'
                          : seat.status === 'HELD'
                            ? 'cursor-not-allowed border-amber-200 bg-amber-50 text-amber-500'
                            : 'cursor-not-allowed border-stone-200 bg-stone-100 text-stone-300 line-through'

                      return (
                        <button
                          key={seat.id}
                          type="button"
                          disabled={seatDisabled}
                          aria-pressed={isSelected}
                          aria-label={`${section.section} hàng ${seat.row} ghế ${seat.number} — ${seatStatusLabel(seat.status)} — ${formatMoney(seat.price)}`}
                          title={`${section.section} · Hàng ${seat.row} · Ghế ${seat.number} · ${seatStatusLabel(seat.status)} · ${formatMoney(seat.price)}`}
                          onClick={() => onToggle(seat)}
                          className={`aspect-square min-h-7 rounded-lg border text-[10px] font-semibold transition ${classes}`}
                        >
                          {seat.number}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}
    </div>
  )
}
