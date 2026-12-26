// A stand-in for Django that follows the agreed contract.
// Run it with `npm run mock` when the real server is not available.
//   showtime 1: the demo   2: no seats   3: VIP, no poster, no overview   5: server error   others: 404
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'

const PORT = Number(process.env.PORT ?? 8000)
const poster = readFileSync(new URL('./poster.svg', import.meta.url))

function tomorrowAt1930() {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Amman' }).format(tomorrow)
  return `${day}T19:30:00+03:00`
}

function demoSeats() {
  const taken = { B1: 'held', C1: 'booked' }
  return [...'ABCDEF'].flatMap((row, rowIndex) =>
    Array.from({ length: 10 }, (_, index) => ({
      id: rowIndex * 10 + index + 1,
      row,
      number: index + 1,
      status: taken[`${row}${index + 1}`] ?? 'available',
    })),
  )
}

function bookingView(id) {
  const demo = {
    id,
    start_time: tomorrowAt1930(),
    price: '6.000',
    experience: 'regular',
    movie: {
      title: 'The Odyssey',
      overview:
        'After ten years of war, Odysseus sets sail for home. The sea, its gods and its monsters have other plans.',
      runtime_minutes: 170,
      poster_url: '/api/mock-poster.svg',
    },
    hall: { name: 'IMAX' },
    seats: demoSeats(),
  }
  if (id === 1) return demo
  if (id === 2) return { ...demo, seats: [] }
  if (id === 3) return { ...demo, experience: 'vip', movie: { ...demo.movie, overview: '', poster_url: '' } }
  return null
}

createServer((request, response) => {
  if (request.url === '/api/mock-poster.svg') {
    response.writeHead(200, { 'Content-Type': 'image/svg+xml' }).end(poster)
    return
  }
  const id = Number(request.url?.match(/^\/api\/showtimes\/(\d+)\/booking-view\/$/)?.[1])
  const body = id === 5 ? null : bookingView(id)
  const status = id === 5 ? 500 : body ? 200 : 404
  response.writeHead(status, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify(body ?? { detail: status === 404 ? 'Not found.' : 'Server error.' }))
}).listen(PORT, '127.0.0.1', () => console.log(`Mock API on http://127.0.0.1:${PORT}`))
