from .models import Booking, BookingSeat
from accounts.models import User
from cinema.models import Movie, Hall, ShowtimeSeat, Showtime, Seat, CatalogStatus
from django.utils import timezone
from datetime import timedelta
from decimal import Decimal
from .services import hold_seats, SeatsUnavailable, SeatsNotFound, ShowtimeStarted
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from django.db import connection
from django.test import TestCase, TransactionTestCase

class HoldSeatsTest(TestCase):

    def setUp(self):

        self.user = User.objects.create_user("Mohammad")

        self.movie = Movie.objects.create(
            title = "The Odyssey",
            overview = "something somehing",
            runtime_minutes = 170,
            status = CatalogStatus.PUBLISHED
        )
        self.hall = Hall.objects.create(
            name = "IMAX"
        )
        self.seat_A1 = Seat.objects.create(
            hall=self.hall,
            number= 1,
            row = "A"
        )
        self.seat_A2 = Seat.objects.create(
            hall=self.hall,
            number= 2,
            row = "A"
        )
        self.seat_A3 = Seat.objects.create(
            hall=self.hall,
            number= 3,
            row = "A"
        )
        self.showtime = Showtime.objects.create(
            movie=self.movie,
            hall=self.hall,
            start_time= timezone.now() + timedelta(days=1),
            price= Decimal("6.000"),
            experience= Showtime.ShowtimeExperience.REGULAR
        )
        self.showtimes_seat_A1 = ShowtimeSeat.objects.create(
            showtime=self.showtime,
            seat= self.seat_A1,
            status= ShowtimeSeat.Status.AVAILABLE
        )
        self.showtimes_seat_A2 = ShowtimeSeat.objects.create(
            showtime=self.showtime,
            seat= self.seat_A2,
            status= ShowtimeSeat.Status.AVAILABLE
        )
        self.showtimes_seat_A3 = ShowtimeSeat.objects.create(
            showtime=self.showtime,
            seat= self.seat_A3,
            status= ShowtimeSeat.Status.AVAILABLE
        )


    def test_hold_saves_booking_and_holds_seats(self):

        seat_ids = [self.showtimes_seat_A1.pk, self.showtimes_seat_A2.pk]

        booking =hold_seats(self.user, self.showtime, seat_ids)

        self.assertEqual(booking.total, 12)
        self.assertEqual(booking.status, Booking.BookingStatus.PENDING)
        self.showtimes_seat_A2.refresh_from_db()
        self.showtimes_seat_A1.refresh_from_db()
        self.assertEqual(self.showtimes_seat_A1.status, ShowtimeSeat.Status.HELD)
        self.assertEqual(self.showtimes_seat_A2.status, ShowtimeSeat.Status.HELD)
        self.assertEqual(BookingSeat.objects.count(), 2)
        self.showtimes_seat_A3.refresh_from_db()
        self.assertEqual(self.showtimes_seat_A3.status, ShowtimeSeat.Status.AVAILABLE)


    def test_taken_seat_rejects_whole_hold(self):

        self.showtimes_seat_A2.status = ShowtimeSeat.Status.BOOKED
        self.showtimes_seat_A2.save(update_fields=['status'])

        seat_ids = [self.showtimes_seat_A2.pk, self.showtimes_seat_A1.pk]

        with self.assertRaises(SeatsUnavailable):
            hold_seats(self.user, self.showtime, seat_ids)

        self.assertEqual(Booking.objects.count(), 0)
        self.showtimes_seat_A1.refresh_from_db()
        self.assertEqual(self.showtimes_seat_A1.status, ShowtimeSeat.Status.AVAILABLE)


    def test_missing_seat_is_rejected(self):

        seat_ids = [self.showtimes_seat_A1.pk, 999999]

        with self.assertRaises(SeatsNotFound):
            hold_seats(self.user, self.showtime, seat_ids)

        self.assertEqual(Booking.objects.count(), 0)


    def test_repeated_seat_is_rejected(self):

        seat_ids = [self.showtimes_seat_A1.pk, self.showtimes_seat_A1.pk]

        with self.assertRaises(SeatsNotFound):
            hold_seats(self.user, self.showtime, seat_ids)

        self.assertEqual(Booking.objects.count(), 0)


    def test_seat_from_another_showtime_is_rejected(self):

        showtime = Showtime.objects.create(
            movie=self.movie,
            hall=self.hall,
            start_time= timezone.now() + timedelta(days=1),
            price= Decimal("6.000"),
            experience= Showtime.ShowtimeExperience.REGULAR
        )

        seat_B1 = Seat.objects.create(
            hall=self.hall,
            number= 1,
            row = "B"
        )
        
        showtime_seat_B1 = ShowtimeSeat.objects.create(
            showtime=showtime,
            seat=seat_B1,
            status= ShowtimeSeat.Status.AVAILABLE
        )

        with self.assertRaises(SeatsNotFound):
            hold_seats(self.user, self.showtime, [showtime_seat_B1.pk])

        self.assertEqual(Booking.objects.count(), 0)


    def test_started_showtime_is_rejected(self):

        self.showtime.start_time = timezone.now() - timedelta(hours=1)
        self.showtime.save(update_fields=['start_time'])

        with self.assertRaises(ShowtimeStarted):
            hold_seats(self.user, self.showtime, [self.showtimes_seat_A1.pk])

        self.showtimes_seat_A1.refresh_from_db()
        self.assertEqual(self.showtimes_seat_A1.status, ShowtimeSeat.Status.AVAILABLE)
        self.assertEqual(Booking.objects.count(), 0)



class HoldSeatsRaceTest(TransactionTestCase):

    def setUp(self):

        self.user_mo = User.objects.create_user("Mohammad")
        self.user_sara = User.objects.create_user("Sara")

        self.movie = Movie.objects.create(
            title = "The Odyssey",
            overview = "something somehing",
            runtime_minutes = 170,
            status = CatalogStatus.PUBLISHED
        )
        self.hall = Hall.objects.create(
            name = "IMAX"
        )
        self.showtime = Showtime.objects.create(
            movie=self.movie,
            hall=self.hall,
            start_time= timezone.now() + timedelta(days=1),
            price= Decimal("6.000"),
            experience= Showtime.ShowtimeExperience.REGULAR
        )
        self.seat_A1 = Seat.objects.create(
            hall=self.hall,
            number= 1,
            row = "A"
        )
        self.showtimes_seat_A1 = ShowtimeSeat.objects.create(
            showtime=self.showtime,
            seat= self.seat_A1,
            status= ShowtimeSeat.Status.AVAILABLE
        )


    def try_to_reserve(self, customer, barrier):
        try:
            barrier.wait()
            hold_seats(customer, self.showtime, [self.showtimes_seat_A1.pk])
            return "reserved"
        except SeatsUnavailable :
            return "rejected"
        finally:
            connection.close()


    def test_only_one_customer_gets_the_seat(self):
        barrier = Barrier(2)

        with ThreadPoolExecutor(max_workers=2) as pool:
            first = pool.submit(self.try_to_reserve, self.user_mo, barrier)
            second = pool.submit(self.try_to_reserve, self.user_sara, barrier)
            results = [first.result(), second.result()]

        self.assertCountEqual(results, ["reserved", "rejected"])
        self.assertEqual(Booking.objects.count(), 1)
        self.assertEqual(BookingSeat.objects.count(), 1)