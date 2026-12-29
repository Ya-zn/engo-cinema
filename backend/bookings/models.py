from django.db import models
from django.conf import settings
from cinema.models import Showtime, ShowtimeSeat
from django.db.models import Q

class Booking(models.Model):

    class BookingStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        CONFIRMED = "confirmed", "Confirmed"
        EXPIRED = "expired", "Expired"
        CANCELLED = "cancelled", "Cancelled"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='bookings'
    )

    showtime = models.ForeignKey(
        Showtime,
        on_delete=models.PROTECT,
        related_name='bookings'
    )

    status = models.CharField(
        max_length=9,
        choices=BookingStatus,
        default=BookingStatus.PENDING
    )

    total = models.DecimalField(max_digits=8, decimal_places=3) 

    hold_expires_at = models.DateTimeField()

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints =[
            models.CheckConstraint(
                condition=(
                Q(total__gt=0)
                ),
                name="booking_total_gt_0"
            ),
        ]

    def __str__(self):
        return f"{self.user}-{self.showtime}-booking"


class BookingSeat(models.Model):

    booking = models.ForeignKey(
        Booking,
        on_delete=models.PROTECT,
        related_name='booking_seats'
    )

    showtime_seat = models.ForeignKey(
        ShowtimeSeat,
        on_delete=models.PROTECT,
        related_name="booking_seats"
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["booking", "showtime_seat"],
                name="every_booking_has_unique_showtime_seat",
            ),
        ]
    def __str__(self):
        return f"{self.booking}-{self.showtime_seat}"