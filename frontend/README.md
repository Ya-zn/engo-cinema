# Engo Cinema frontend

React, TypeScript and Tailwind CSS. The first screen shows one showtime and its seat map.

## Run it

Needs Node 22.12 or newer (24 is fine).

```
npm install
npm run dev
```

Open http://localhost:5173/showtimes/1. Vite passes every `/api` request to Django at http://127.0.0.1:8000, so start the backend first.

To see the screen without Django, stop the backend and run `npm run mock` in a second terminal. The mock server follows the same contract: showtime 1 is the demo, 2 has no seats, 3 is VIP without a poster, 5 fails, and anything else is a 404.

## Check it

```
npm test
npm run build
npm run lint
```

## Where things are

- `src/api/bookingView.ts`: the API contract as types, and the request itself
- `src/showtime/useBookingView.ts`: loading, the five-minute refresh, and failures
- `src/showtime/ShowtimePage.tsx`: what is on screen for each result, and which seats are chosen
- `src/showtime/SeatMap.tsx`: the hall, with mouse and keyboard selection

"Continue" does not hold seats yet. It says so on screen until the hold endpoint exists.
