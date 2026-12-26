import { useEffect, useState } from 'react'
import type { BookingView, Seat } from '../api/bookingView'
import { formatTime } from './format'
import { Notice } from './Notice'
import { SeatLegend } from './SeatLegend'
import { SeatMap } from './SeatMap'
import { SelectionBar } from './SelectionBar'
import { ShowtimeHeader } from './ShowtimeHeader'
import { seatLabel } from './seats'
import { useBookingView } from './useBookingView'

export function ShowtimePage({ showtimeId }: { showtimeId: string }) {
  const { state, retry } = useBookingView(showtimeId)

  switch (state.status) {
    case 'loading':
      return <LoadingRoom />
    case 'not-found':
      return (
        <Notice title="This showtime is not available">
          It may have been removed, or the link may be wrong. Choose another showtime.
        </Notice>
      )
    case 'error':
      return (
        <Notice title="The showtime did not load" onRetry={retry}>
          The cinema's server did not answer. Check your connection and try again.
        </Notice>
      )
    case 'ready':
      return (
        <Showtime
          view={state.view}
          staleSince={state.refreshFailed ? state.loadedAt : null}
          onRefresh={retry}
        />
      )
  }
}

type ShowtimeProps = { view: BookingView; staleSince: number | null; onRefresh: () => void }

function Showtime({ view, staleSince, onRefresh }: ShowtimeProps) {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<number>>(new Set())
  const [pressedContinue, setPressedContinue] = useState(false)

  // The server's newest answer always wins over what was chosen on this screen.
  const picked = view.seats.filter((seat) => selectedIds.has(seat.id))
  const chosen = picked.filter((seat) => seat.status === 'available')
  const lost = picked.filter((seat) => seat.status !== 'available')

  useEffect(() => {
    document.title = `${view.movie.title}, ${formatTime(view.start_time)} | Engo Cinema`
  }, [view.movie.title, view.start_time])

  function toggle(seat: Seat) {
    const next = new Set(chosen.map((item) => item.id)) // lost seats drop out here
    if (!next.delete(seat.id)) next.add(seat.id)
    setSelectedIds(next)
    setPressedContinue(false)
  }

  let message = ''
  if (lost.length > 0) {
    const names = lost.map(seatLabel).join(', ')
    message = `${names} ${lost.length === 1 ? 'was' : 'were'} just taken. Choose another seat.`
  } else if (pressedContinue && chosen.length > 0) {
    // Replaced by the real hold request when POST hold exists.
    message = 'Booking is not open yet, so these seats are not held for you.'
  }

  return (
    <>
      <main className="pb-44">
        <ShowtimeHeader view={view} />

        <section aria-labelledby="seats-heading" className="mt-10 sm:mt-16">
          <h2 id="seats-heading" className="sr-only">
            Seats
          </h2>
          {staleSince !== null && (
            <p role="alert" className="mx-auto mb-5 max-w-5xl px-4 sm:px-8">
              These seats are from {formatTime(staleSince)} and may have changed.{' '}
              <button type="button" onClick={onRefresh} className="font-semibold text-lamp underline">
                Refresh
              </button>
            </p>
          )}
          {view.seats.length === 0 ? (
            <p className="mx-auto max-w-5xl px-4 text-lg sm:px-8">
              Seats for this showtime are not on sale yet. Come back later or choose another showtime.
            </p>
          ) : (
            <>
              <SeatMap
                seats={view.seats}
                selectedIds={selectedIds}
                posterUrl={view.movie.poster_url}
                onToggle={toggle}
              />
              <SeatLegend />
            </>
          )}
        </section>
      </main>
      {view.seats.length > 0 && (
        <SelectionBar view={view} chosen={chosen} message={message} onContinue={() => setPressedContinue(true)} />
      )}
    </>
  )
}

function LoadingRoom() {
  return (
    <main className="mx-auto max-w-5xl px-4 pt-12 sm:px-8">
      <p role="status" className="font-display text-4xl font-bold">
        Loading the showtime
      </p>
      <div aria-hidden="true" className="mt-16 grid animate-pulse justify-center gap-2 motion-reduce:animate-none">
        {Array.from({ length: 6 }, (_, row) => (
          <div key={row} className="flex gap-1 sm:gap-2">
            {Array.from({ length: 10 }, (_, seat) => (
              <span key={seat} className="h-11 w-7 rounded-t-lg rounded-b-sm bg-velvet/40 sm:w-14" />
            ))}
          </div>
        ))}
      </div>
    </main>
  )
}
