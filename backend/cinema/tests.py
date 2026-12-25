from rest_framework.test import APITestCase
from .models import Movie, Hall, Showtime, ShowtimeSeat, Seat, CatalogStatus
from django.utils import timezone

class BookingDetailTest(APITestCase):

    def setUp(self):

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
        self.seat_B1 = Seat.objects.create(
            hall=self.hall,
            number= 1,
            row = "B"
        )
        self.seat_C1 = Seat.objects.create(
            hall=self.hall,
            number= 1,
            row = "C"
        )
        self.showtime = Showtime.objects.create(
            movie=self.movie,
            hall=self.hall,
            start_time= timezone.now(),
            price= "6.000",
            experience= Showtime.ShowtimeExperience.REGULAR
        )
        self.showtimes_seat_A1 = ShowtimeSeat.objects.create(
            showtime=self.showtime,
            seat= self.seat_A1,
            status= ShowtimeSeat.Status.AVAILABLE
        )
        self.showtimes_seat_B1 = ShowtimeSeat.objects.create(
            showtime=self.showtime,
            seat= self.seat_B1,
            status= ShowtimeSeat.Status.HELD
        )
        self.showtimes_seat_C1 = ShowtimeSeat.objects.create(
            showtime=self.showtime,
            seat= self.seat_C1,
            status= ShowtimeSeat.Status.BOOKED
        )

    def test_returns_booking_fields(self):

        response = self.client.get(f"/api/showtimes/{self.showtime.id}/booking-view/")

        self.assertEqual(response.status_code, 200, response.data)
        body = response.json()
        self.assertEqual(set(body), {"id", "movie", "start_time", "hall", "seats", "experience", "price"})
        self.assertEqual(body["movie"]["title"], "The Odyssey")
        self.assertEqual(len(body["seats"]), 3)


    def test_missing_showtime_returns_404(self):

        response = self.client.get(f"/api/showtimes/999/booking-view/")

        self.assertEqual(response.status_code, 404, response.data)

    def test_unpublished_movie_returns_404(self):

        self.movie.status = CatalogStatus.DRAFT
        self.movie.save()

        response = self.client.get(f"/api/showtimes/{self.showtime.id}/booking-view/")

        self.assertEqual(response.status_code, 404, response.data)

    def test_seats_are_ordered_by_row_then_number(self):
        seat_A10 = Seat.objects.create(
            hall=self.hall,
            row="A",
            number=10
        )
        seat_A2 = Seat.objects.create(
            hall=self.hall,
            row="A",
            number=2
        )
        Showtime_seat_A10= ShowtimeSeat.objects.create(
            showtime=self.showtime,
            seat=seat_A10,
            status=ShowtimeSeat.Status.AVAILABLE
        )
        Showtime_seat_A2= ShowtimeSeat.objects.create(
            showtime=self.showtime,
            seat=seat_A2,
            status=ShowtimeSeat.Status.AVAILABLE
        )

        response = self.client.get(f'/api/showtimes/{self.showtime.id}/booking-view/')

        self.assertEqual(response.status_code, 200, response.data)
        body = response.json()
        labels = [f"{seat['row']}{seat['number']}" for seat in body["seats"]]
        self.assertEqual(labels, ["A1", "A2", "A10", "B1", "C1"])