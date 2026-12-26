import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchBookingView, NotFoundError, type BookingView } from '../api/bookingView'

export const REFRESH_EVERY_MS = 5 * 60 * 1000

export type BookingViewState =
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'error' }
  | { status: 'ready'; view: BookingView; loadedAt: number; refreshFailed: boolean }

/** Loads one showtime, then asks the server for a new copy every five minutes. */
export function useBookingView(showtimeId: string) {
  const [state, setState] = useState<BookingViewState>({ status: 'loading' })
  const request = useRef<AbortController | null>(null)
  const loadedAt = useRef(0)

  const load = useCallback(async () => {
    // Only the newest request may update the screen.
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller

    try {
      const view = await fetchBookingView(showtimeId, controller.signal)
      if (controller.signal.aborted) return
      loadedAt.current = Date.now()
      setState({ status: 'ready', view, loadedAt: loadedAt.current, refreshFailed: false })
    } catch (error) {
      if (controller.signal.aborted) return
      if (error instanceof NotFoundError) {
        setState({ status: 'not-found' })
        return
      }
      // A failed refresh keeps the last map on screen and says that it is old.
      setState((current) =>
        current.status === 'ready' ? { ...current, refreshFailed: true } : { status: 'error' },
      )
    }
  }, [showtimeId])

  useEffect(() => {
    void load()
    const timer = setInterval(() => void load(), REFRESH_EVERY_MS)

    // Browsers slow timers down in hidden tabs, so an old map is also
    // refreshed as soon as the customer comes back to the page.
    const onVisible = () => {
      const isOld = Date.now() - loadedAt.current >= REFRESH_EVERY_MS
      if (document.visibilityState === 'visible' && isOld) void load()
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      request.current?.abort()
    }
  }, [load])

  const retry = useCallback(() => {
    setState((current) => (current.status === 'ready' ? current : { status: 'loading' }))
    void load()
  }, [load])

  return { state, retry }
}
