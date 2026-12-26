import type { BookingView, Seat } from '../api/bookingView'
import { formatDate, formatTime, formatTotal } from './format'
import { seatLabel } from './seats'

type Props = { view: BookingView; chosen: Seat[]; message: string; onContinue: () => void }

/** Always in reach at the bottom: what is chosen, for when, and the next step. */
export function SelectionBar({ view, chosen, message, onContinue }: Props) {
  const count = chosen.length
  const when = `${formatTime(view.start_time)}, ${formatDate(view.start_time, 'short')}`

  return (
    <section aria-label="Your seats" className="selection-bar">
      <p role="status" className={message ? 'mx-auto max-w-5xl pb-2 font-semibold' : 'sr-only'}>
        {message}
      </p>
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate font-display text-2xl leading-tight font-bold">
            {count === 0 ? 'Choose your seats' : chosen.map(seatLabel).join(', ')}
          </p>
          <p className="flex flex-wrap gap-x-4 text-sm">
            {count > 0 && <strong className="whitespace-nowrap">{formatTotal(view.price, count)} JOD</strong>}
            <span className="whitespace-nowrap">{when}</span>
          </p>
        </div>
        <button type="button" className="button button-dark shrink-0" disabled={count === 0} onClick={onContinue}>
          Continue{' '}
          {count > 0 && (
            <span className="max-sm:hidden">
              with {count} {count === 1 ? 'seat' : 'seats'}
            </span>
          )}
        </button>
      </div>
    </section>
  )
}
