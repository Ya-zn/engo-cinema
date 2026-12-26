const ITEMS = [
  { state: 'available', word: 'Open', meaning: 'you can choose it' },
  { state: 'selected', word: 'Yours', meaning: 'you have chosen it' },
  { state: 'held', word: 'Held', meaning: 'someone is paying, so it may open again' },
  { state: 'booked', word: 'Booked', meaning: 'sold' },
]

export function SeatLegend() {
  return (
    <ul className="mx-auto mt-10 grid w-fit gap-x-10 gap-y-3 sm:grid-cols-2">
      {ITEMS.map(({ state, word, meaning }) => (
        <li key={state} className="flex items-center gap-3">
          <span className="seat seat-sample" data-state={state} aria-hidden="true" />
          <span>
            <strong className="font-semibold">{word}:</strong> <span className="text-dust">{meaning}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
