from django.utils import timezone
from datetime import timedelta
from django.db import transaction
from cinema.models import ShowtimeSeat
from .models import Booking, BookingSeat

class SeatsNotFound(Exception):
    pass

class SeatsUnavailable(Exception):
    pass

class ShowtimeStarted(Exception):
    pass

def hold_seats(user, showtime, showtime_seat_ids):

    if showtime.start_time < timezone.now():
        raise ShowtimeStarted("This showtime has already started")

    with transaction.atomic():

        seats = list(
            ShowtimeSeat.objects
            .select_for_update()
            .filter(id__in=showtime_seat_ids , showtime=showtime)
            .order_by("id")
        )

        if(len(showtime_seat_ids) != len(set(seats))):
            raise SeatsNotFound("Some seats were not found or repeated")

        for seat in seats:
            if seat.status != ShowtimeSeat.Status.AVAILABLE:
                raise SeatsUnavailable("One seat or more not available")


        total= showtime.price * len(showtime_seat_ids)

        hold_expires_at = timezone.now() + timedelta(minutes=15)

        booking = Booking.objects.create(
            user=user,
            showtime=showtime,
            total=total,
            hold_expires_at=hold_expires_at
        )

        for seat in seats:
            BookingSeat.objects.create(
                booking=booking,
                showtime_seat=seat
            )

            seat.status= ShowtimeSeat.Status.HELD
            seat.save(update_fields=['status'])

    return booking