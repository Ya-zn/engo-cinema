import type { ReactNode } from 'react'

type Props = { title: string; children: ReactNode; onRetry?: () => void }

/** A full-page message for the moments when there is no showtime to draw. */
export function Notice({ title, children, onRetry }: Props) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-5">
      <h1 className="font-display text-6xl leading-[0.95] font-bold text-balance">{title}</h1>
      <p className="text-lg text-dust">{children}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="button mt-2 self-start">
          Try again
        </button>
      )}
    </main>
  )
}
