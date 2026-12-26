import type {
  BookingResponse,
  EventResponse,
  EventStatus,
  PageResponse,
  PaymentResponse,
  ProblemDetail,
  SeatResponse,
  TokenResponse,
  UserResponse,
  VenueResponse,
} from '../types'

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? ''
const TOKEN_KEY = 'seatlock.token'

export class ApiError extends Error {
  status: number
  title?: string
  detail?: string
  errors?: ProblemDetail['errors']

  constructor(status: number, body: ProblemDetail) {
    super(body.detail || body.title || `Request failed with status ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.title = body.title
    this.detail = body.detail
    this.errors = body.errors
  }
}

export function getStoredToken(): string | null {
  return window.localStorage.getItem(TOKEN_KEY)
}

export function storeToken(token: string | null) {
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token)
  } else {
    window.localStorage.removeItem(TOKEN_KEY)
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  const token = getStoredToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE}${path}`, { ...init, headers })
  if (!response.ok) {
    let body: ProblemDetail = { status: response.status, title: response.statusText }
    try {
      body = (await response.json()) as ProblemDetail
    } catch {
      // Keep the HTTP status fallback when the server returns a non-JSON body.
    }
    throw new ApiError(response.status, body)
  }

  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

export const api = {
  login(email: string, password: string) {
    return request<TokenResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },

  register(email: string, password: string) {
    return request<UserResponse>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },

  listEvents(params?: { status?: EventStatus; size?: number; sort?: string }) {
    const query = new URLSearchParams()
    if (params?.status) query.set('status', params.status)
    query.set('size', String(params?.size ?? 100))
    query.set('sort', params?.sort ?? 'startsAt')
    return request<PageResponse<EventResponse>>(`/api/v1/events?${query.toString()}`)
  },

  getEvent(id: number) {
    return request<EventResponse>(`/api/v1/events/${id}`)
  },

  listVenues() {
    return request<PageResponse<VenueResponse>>('/api/v1/venues?size=100&sort=id')
  },

  listSeats(eventId: number) {
    return request<SeatResponse[]>(`/api/v1/events/${eventId}/seats`)
  },

  createBooking(eventId: number, seatIds: number[]) {
    return request<BookingResponse>('/api/v1/bookings', {
      method: 'POST',
      body: JSON.stringify({ eventId, seatIds }),
    })
  },

  getBooking(id: number) {
    return request<BookingResponse>(`/api/v1/bookings/${id}`)
  },

  listMyBookings() {
    return request<PageResponse<BookingResponse>>(
      '/api/v1/bookings/me?size=50&sort=createdAt,desc',
    )
  },

  cancelBooking(id: number) {
    return request<BookingResponse>(`/api/v1/bookings/${id}/cancel`, { method: 'POST' })
  },

  payBooking(id: number, paymentMethod: string, idempotencyKey: string) {
    return request<PaymentResponse>(`/api/v1/bookings/${id}/pay`, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({ paymentMethod }),
    })
  },
}
