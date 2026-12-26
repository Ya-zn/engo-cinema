import type { Seat } from '../api/bookingView'

export type SeatRow = { name: string; seats: Seat[] }

/** The API sends one flat list. The screen draws rows. */
export function groupIntoRows(seats: Seat[]): SeatRow[] {
  const rows = new Map<string, Seat[]>()
  for (const seat of seats) {
    const row = rows.get(seat.row)
    if (row) row.push(seat)
    else rows.set(seat.row, [seat])
  }
  return [...rows].map(([name, rowSeats]) => ({ name, seats: rowSeats }))
}

export function seatLabel(seat: Seat): string {
  return `${seat.row}${seat.number}`
}

/** Where an arrow key leads from one seat, or null at the edge of the hall. */
export function neighbour(rows: SeatRow[], from: Seat, key: string): Seat | null {
  const rowIndex = rows.findIndex((row) => row.name === from.row)
  const row = rows[rowIndex].seats
  const index = row.indexOf(from)

  if (key === 'ArrowLeft') return row[index - 1] ?? null
  if (key === 'ArrowRight') return row[index + 1] ?? null
  if (key === 'Home') return row[0]
  if (key === 'End') return row[row.length - 1]

  const target = rows[rowIndex + (key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0)]
  if (!target || target === rows[rowIndex]) return null
  // Rows can have different lengths, so take the closest seat number.
  return target.seats.reduce((best, seat) =>
    Math.abs(seat.number - from.number) < Math.abs(best.number - from.number) ? seat : best,
  )
}
