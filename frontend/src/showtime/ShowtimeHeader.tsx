import { useState } from 'react'
import type { BookingView } from '../api/bookingView'
import { formatDate, formatRuntime, formatTime } from './format'

export function ShowtimeHeader({ view }: { view: BookingView }) {
  const { movie, hall } = view
  const openSeats = view.seats.filter((seat)=> seat.status === 'available').length
  const [posterFailed, setPosterFailed] = useState(false)
  const showPoster = movie.poster_url !== '' && !posterFailed
  return (
    <header className="mx-auto grid max-w-5xl grid-cols-[auto_1fr] gap-x-4 gap-y-5 px-4 pt-5 sm:gap-x-10 sm:px-8 sm:pt-12">
      {showPoster && (
        <img
          src={movie.poster_url}
          alt={`Poster for ${movie.title}`}
          onError={() => setPosterFailed(true)}
          className="aspect-2/3 w-28 rounded-sm object-cover sm:row-span-2 sm:w-60"
        />
      )}

      <div className={showPoster ? 'self-end sm:self-auto' : 'col-span-2'}>
        <h1 className="font-display text-[clamp(2.75rem,11vw,7rem)] leading-[0.86] font-extrabold text-balance">
          {movie.title}
        </h1>
        <p className="mt-3 flex flex-wrap items-baseline gap-x-3 font-display leading-none text-lamp sm:mt-5">
          <time dateTime={view.start_time} className="contents">
            <span className="text-4xl font-bold sm:text-6xl">{formatTime(view.start_time)}</span>
            <span className="text-2xl font-semibold sm:text-4xl">{formatDate(view.start_time)}</span>
          </time>
        </p>
      </div>

      <div className="col-span-2 sm:col-span-1 sm:col-start-2">
        <dl className="flex flex-wrap gap-x-7 gap-y-2">
          <Fact name="Hall" value={hall.name} />
          <Fact name="Ticket" value={`${view.price} JOD`} />
          <Fact name="Seats" value={`${openSeats} open`} />
          {movie.runtime_minutes > 0 && <Fact name="Length" value={formatRuntime(movie.runtime_minutes)} />}
          {view.experience === 'vip' && <Fact name="Showtime" value="VIP" />}
        </dl>
        {movie.overview && <p className="mt-4 max-w-[62ch] text-dust">{movie.overview}</p>}
      </div>
    </header>
  )
}

function Fact({ name, value }: { name: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-dust">{name}</dt>
      <dd className="text-lg font-semibold">{value}</dd>
    </div>
  )
}
