import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import type { Seat } from '../api/bookingView'
import { groupIntoRows, neighbour, seatLabel } from './seats'

type Props = {
  seats: Seat[]
  selectedIds: ReadonlySet<number>
  posterUrl: string
  onToggle: (seat: Seat) => void
}

const STATE_WORD = { available: 'Open', held: 'Held', booked: 'Booked', selected: 'Yours' }

export function SeatMap({ seats, selectedIds, posterUrl, onToggle }: Props) {
  const rows = useMemo(() => groupIntoRows(seats), [seats])
  const columns = Math.max(...seats.map((seat) => seat.number))
  const buttons = useRef(new Map<number, HTMLButtonElement>())

  // Tab enters the map once; arrow keys move inside it. Sixty Tab presses
  // to get past the seats would make the page unusable from a keyboard.
  const [focusedId, setFocusedId] = useState<number | null>(null)
  const entrySeat =
    seats.find((seat) => seat.id === focusedId) ?? seats.find((seat) => seat.status === 'available') ?? seats[0]

  function moveFocus(event: KeyboardEvent, seat: Seat) {
    const next = neighbour(rows, seat, event.key)
    if (!next) return
    event.preventDefault()
    buttons.current.get(next.id)?.focus()
  }

  return (
    <div className="room" style={{ '--columns': columns } as CSSProperties}>
      <div className="screen-light" aria-hidden="true">
        {posterUrl && <img src={posterUrl} alt="" onError={(event) => (event.currentTarget.hidden = true)} />}
      </div>
      <div className="screen" aria-hidden="true">
        {posterUrl && <img src={posterUrl} alt="" onError={(event) => (event.currentTarget.hidden = true)} />}
      </div>
      <p className="relative pt-2 pb-6 text-center text-sm text-dust">Screen</p>

      <div className="seat-scroll">
        <div role="group" aria-label="Seat map" aria-describedby="seat-help" className="relative mx-auto w-fit">
          {rows.map((row) => (
            <div key={row.name} role="group" aria-label={`Row ${row.name}`} className="seat-row">
              <span aria-hidden="true" className="self-center font-display text-lg font-semibold text-dust">
                {row.name}
              </span>
              {row.seats.map((seat) => {
                const isOpen = seat.status === 'available'
                const state = isOpen && selectedIds.has(seat.id) ? 'selected' : seat.status
                return (
                  <button
                    key={seat.id}
                    ref={(element) => {
                      if (element) buttons.current.set(seat.id, element)
                      else buttons.current.delete(seat.id)
                    }}
                    type="button"
                    className="seat"
                    data-state={state}
                    style={{ gridColumn: seat.number + 1, '--bend': bend(seat.number, columns) } as CSSProperties}
                    aria-label={`Seat ${seatLabel(seat)}, ${STATE_WORD[state].toLowerCase()}`}
                    aria-pressed={isOpen ? state === 'selected' : undefined}
                    // aria-disabled instead of disabled: arrow keys can still reach
                    // the seat and hear why it cannot be chosen.
                    aria-disabled={!isOpen}
                    tabIndex={seat.id === entrySeat.id ? 0 : -1}
                    onFocus={() => setFocusedId(seat.id)}
                    onKeyDown={(event) => moveFocus(event, seat)}
                    onClick={() => isOpen && onToggle(seat)}
                  >
                    <span className="seat-label">{seatLabel(seat)}</span>
                    <span className="seat-state">{STATE_WORD[state]}</span>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      <p id="seat-help" className="sr-only">
        Use the arrow keys to move between seats and Space to choose one.
      </p>
    </div>
  )
}

/** 0 in the middle of a row and 1 at its ends, so rows curve towards the screen. */
function bend(number: number, columns: number): number {
  if (columns < 2) return 0
  const fromCentre = (2 * (number - 1)) / (columns - 1) - 1
  return Number((fromCentre * fromCentre).toFixed(3))
}
