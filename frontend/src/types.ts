export type EventStatus = 'DRAFT' | 'ON_SALE' | 'CANCELLED' | 'FINISHED'
export type SeatStatus = 'AVAILABLE' | 'HELD' | 'BOOKED'
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'EXPIRED' | 'CANCELLED'
export type PaymentStatus = 'SUCCEEDED' | 'FAILED'
export type Role = 'USER' | 'ADMIN'

export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface VenueResponse {
  id: number
  name: string
  city: string
  address: string
  createdAt: string
}

export interface EventResponse {
  id: number
  venueId: number
  venueName: string
  name: string
  description: string | null
  startsAt: string
  status: EventStatus
  createdAt: string
}

export interface SeatResponse {
  id: number
  section: string
  row: string
  number: number
  price: number
  status: SeatStatus
}

export interface BookedSeat {
  id: number
  section: string
  row: string
  number: number
  price: number
}

export interface BookingResponse {
  id: number
  eventId: number
  eventName: string
  seats: BookedSeat[]
  totalPrice: number
  status: BookingStatus
  expiresAt: string
  createdAt: string
}

export interface PaymentResponse {
  id: number
  bookingId: number
  amount: number
  status: PaymentStatus
  failureReason: string | null
  createdAt: string
}

export interface TokenResponse {
  accessToken: string
  tokenType: string
  expiresIn: number
}

export interface UserResponse {
  id: number
  email: string
  role: Role
  createdAt: string
}

export interface FieldViolation {
  field: string
  message: string
}

export interface ProblemDetail {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  errors?: FieldViolation[]
}
