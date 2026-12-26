// The agreed contract for GET /api/showtimes/<id>/booking-view/.
// Field names match the Django serializer exactly.

export type SeatStatus = 'available' | 'held' | 'booked'

export type Seat = {
  id: number // ShowtimeSeat id, the one a hold request will send
  row: string
  number: number
  status: SeatStatus
}

export type BookingView = {
  id: number
  start_time: string // ISO 8601 with offset
  price: string // JOD with three decimals, for example "6.000"
  experience: 'regular' | 'vip'
  movie: {
    title: string
    overview: string // may be empty
    runtime_minutes: number
    poster_url: string // may be empty
  }
  hall: { name: string }
  seats: Seat[]
}

export class NotFoundError extends Error {}

export async function fetchBookingView(showtimeId: string, signal?: AbortSignal): Promise<BookingView> {
  const response = await fetch(`/api/showtimes/${encodeURIComponent(showtimeId)}/booking-view/`, { signal })

  // fetch only rejects when no response arrives at all.
  // A 404 or a 500 is still a response, so the status is checked here.
  if (response.status === 404) throw new NotFoundError()
  if (!response.ok) throw new Error(`Unexpected status ${response.status}`)

  return response.json()
}
