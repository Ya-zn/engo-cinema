import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import type { BookingView, SeatStatus } from '../api/bookingView'
import { ShowtimePage } from './ShowtimePage'
import { REFRESH_EVERY_MS } from './useBookingView'

function bookingView(changes: Partial<Record<string, SeatStatus>> = {}): BookingView {
  const statuses: Record<string, SeatStatus> = {
    A1: 'available',
    A2: 'available',
    B1: 'held',
    B2: 'available',
    C1: 'booked',
    ...(changes as Record<string, SeatStatus>),
  }
  return {
    id: 1,
    start_time: '2026-12-25T16:30:00Z', // 19:30 in Amman
    price: '6.000',
    experience: 'regular',
    movie: { title: 'The Odyssey', overview: 'A long way home.', runtime_minutes: 170, poster_url: '' },
    hall: { name: 'IMAX' },
    seats: Object.entries(statuses).map(([label, status], index) => ({
      id: 100 + index,
      row: label[0],
      number: Number(label.slice(1)),
      status,
    })),
  }
}

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

/** Answers each request with the next reply, and repeats the last one. */
function serverAnswers(...replies: (() => Response | Promise<Response>)[]) {
  const fetchMock = vi.fn(async () => (replies.length > 1 ? replies.shift()! : replies[0])())
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const seat = (name: RegExp) => screen.getByRole('button', { name })

test('a guest sees the showtime and the state of every seat as text', async () => {
  const fetchMock = serverAnswers(() => reply(bookingView()))
  render(<ShowtimePage showtimeId="1" />)

  expect(await screen.findByRole('heading', { name: 'The Odyssey' })).toBeVisible()
  expect(fetchMock.mock.calls[0]).toEqual(['/api/showtimes/1/booking-view/', expect.anything()])
  expect(screen.getByText('19:30')).toBeVisible()
  expect(screen.getByText('Friday 25 December')).toBeVisible()
  expect(screen.getByText('IMAX')).toBeVisible()
  expect(within(seat(/^Seat A1,/)).getByText('Open')).toBeVisible()
  expect(within(seat(/^Seat B1,/)).getByText('Held')).toBeVisible()
  expect(within(seat(/^Seat C1,/)).getByText('Booked')).toBeVisible()
})

test('held and booked seats cannot be chosen by mouse or keyboard', async () => {
  const user = userEvent.setup()
  serverAnswers(() => reply(bookingView()))
  render(<ShowtimePage showtimeId="1" />)
  await screen.findByRole('heading', { name: 'The Odyssey' })

  await user.click(seat(/^Seat B1,/))
  await user.keyboard(' ')
  await user.click(seat(/^Seat C1,/))
  await user.keyboard('{Enter}')

  expect(screen.getByText('Choose your seats')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled()
  expect(screen.queryByText(/just taken/)).not.toBeInTheDocument()
})

test('seats can be chosen from the keyboard and the total follows', async () => {
  const user = userEvent.setup()
  serverAnswers(() => reply(bookingView()))
  render(<ShowtimePage showtimeId="1" />)
  await screen.findByRole('heading', { name: 'The Odyssey' })

  await user.tab()
  expect(seat(/^Seat A1,/)).toHaveFocus()
  await user.keyboard(' {ArrowRight} ')

  expect(seat(/^Seat A2, yours/)).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByText('A1, A2')).toBeVisible()
  expect(screen.getByText('12.000 JOD')).toBeVisible()

  await user.keyboard('{ArrowDown}')
  expect(seat(/^Seat B2,/)).toHaveFocus()
})

test('a chosen seat that someone else takes leaves the selection with a message', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  serverAnswers(
    () => reply(bookingView()),
    () => reply(bookingView({ A1: 'held' })),
  )
  render(<ShowtimePage showtimeId="1" />)
  await screen.findByRole('heading', { name: 'The Odyssey' })
  await user.click(seat(/^Seat A1,/))
  await user.click(seat(/^Seat A2,/))

  await act(() => vi.advanceTimersByTimeAsync(REFRESH_EVERY_MS))

  expect(screen.getByText('A1 was just taken. Choose another seat.')).toBeVisible()
  expect(seat(/^Seat A1, held/)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Continue with 1 seat' })).toBeEnabled()

  await user.click(seat(/^Seat B2,/))
  expect(screen.queryByText(/just taken/)).not.toBeInTheDocument()
})

test('a failed refresh keeps the map and says that it is old', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  serverAnswers(
    () => reply(bookingView()),
    () => reply({ detail: 'Server error.' }, 500),
  )
  render(<ShowtimePage showtimeId="1" />)
  await screen.findByRole('heading', { name: 'The Odyssey' })

  await act(() => vi.advanceTimersByTimeAsync(REFRESH_EVERY_MS))

  expect(screen.getByRole('alert')).toHaveTextContent('may have changed')
  expect(seat(/^Seat A1,/)).toBeVisible()
})

test('a missing showtime gets its own message', async () => {
  serverAnswers(() => reply({ detail: 'Not found.' }, 404))
  render(<ShowtimePage showtimeId="999" />)
  expect(await screen.findByRole('heading', { name: 'This showtime is not available' })).toBeVisible()
})

test('a server that does not answer can be tried again', async () => {
  const user = userEvent.setup()
  serverAnswers(
    () => Promise.reject(new TypeError('Failed to fetch')),
    () => reply(bookingView()),
  )
  render(<ShowtimePage showtimeId="1" />)

  await user.click(await screen.findByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('heading', { name: 'The Odyssey' })).toBeVisible()
})

test('a showtime without seats explains itself instead of drawing an empty hall', async () => {
  serverAnswers(() => reply({ ...bookingView(), seats: [] }))
  render(<ShowtimePage showtimeId="2" />)
  expect(await screen.findByText(/not on sale yet/)).toBeVisible()
  expect(screen.queryByRole('group', { name: 'Seat map' })).not.toBeInTheDocument()
})
