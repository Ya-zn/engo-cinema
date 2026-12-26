import { Navigate, Route, Routes, useParams } from 'react-router'
import { ShowtimePage } from './showtime/ShowtimePage'
import { Notice } from './showtime/Notice'

function ShowtimeRoute() {
  const { showtimeId = '' } = useParams()
  // The key gives every showtime its own fresh page, so a selection
  // made for one showtime can never leak into another.
  return <ShowtimePage key={showtimeId} showtimeId={showtimeId} />
}

export default function App() {
  return (
    <Routes>
      {/* Temporary: goes away when the home page exists. */}
      <Route path="/" element={<Navigate to="/showtimes/1" replace />} />
      <Route path="/showtimes/:showtimeId" element={<ShowtimeRoute />} />
      <Route
        path="*"
        element={<Notice title="There is no page at this address">Check the link and try again.</Notice>}
      />
    </Routes>
  )
}
