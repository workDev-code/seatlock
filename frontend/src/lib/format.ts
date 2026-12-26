import type { BookingStatus, EventStatus, PaymentStatus, SeatStatus } from '../types'

export function formatMoney(value: number | string): string {
  const numberValue = typeof value === 'string' ? Number(value) : value
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(numberValue)}đ`
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso))
}

export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: 'short',
  }).format(new Date(iso))
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso))
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} · ${formatTime(iso)}`
}

export function isPast(iso: string): boolean {
  return new Date(iso).getTime() <= Date.now()
}

export function eventStatusLabel(status: EventStatus): string {
  switch (status) {
    case 'ON_SALE':
      return 'Đang mở bán'
    case 'DRAFT':
      return 'Sắp mở bán'
    case 'CANCELLED':
      return 'Đã hủy'
    case 'FINISHED':
      return 'Đã kết thúc'
  }
}

export function bookingStatusLabel(status: BookingStatus): string {
  switch (status) {
    case 'PENDING':
      return 'Chờ thanh toán'
    case 'CONFIRMED':
      return 'Đã xác nhận'
    case 'EXPIRED':
      return 'Hết hạn giữ ghế'
    case 'CANCELLED':
      return 'Đã hủy'
  }
}

export function seatStatusLabel(status: SeatStatus): string {
  switch (status) {
    case 'AVAILABLE':
      return 'Còn trống'
    case 'HELD':
      return 'Đang được giữ'
    case 'BOOKED':
      return 'Đã bán'
  }
}

export function paymentStatusLabel(status: PaymentStatus): string {
  return status === 'SUCCEEDED' ? 'Thành công' : 'Thất bại'
}

export function eventGradient(id: number): string {
  const palettes = [
    'linear-gradient(135deg, #16302b 0%, #2f6f64 55%, #f7b267 100%)',
    'linear-gradient(135deg, #2b2145 0%, #734b8a 52%, #f25c2a 100%)',
    'linear-gradient(135deg, #0f2740 0%, #1e6f8f 55%, #f4d35e 100%)',
    'linear-gradient(135deg, #3a1c1c 0%, #b24c3b 52%, #f7c59f 100%)',
    'linear-gradient(135deg, #1e293b 0%, #3b5f7a 55%, #f25c2a 100%)',
    'linear-gradient(135deg, #1f3b2f 0%, #5f8f5c 55%, #e9c46a 100%)',
  ]
  return palettes[Math.abs(id) % palettes.length]
}

export function rowLabelIndex(label: string): number {
  let value = 0
  for (const character of label.toUpperCase()) {
    value = value * 26 + (character.charCodeAt(0) - 64)
  }
  return value - 1
}
