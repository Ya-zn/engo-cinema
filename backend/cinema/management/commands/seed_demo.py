from django.core.management.base import BaseCommand
from cinema.models import Movie, Hall, Showtime, ShowtimeSeat, Seat, CatalogStatus
from datetime import timedelta
from django.utils import timezone
from django.db import transaction
from decimal import Decimal

class Command(BaseCommand):
    help = "Create demo data for the Odyssey showtime."

    def handle(self, *args, **options):

        with transaction.atomic():
        
            movie, created = Movie.objects.update_or_create(

                title = "The Odyssey",
                defaults={
                    'status': CatalogStatus.PUBLISHED,

                    'runtime_minutes':170,

                    'overview':'Following the Trojan War, Odysseus faces storms, gods, and monsters—including Polyphemus, the Sirens, Calypso, and the underworld—on his voyage back to Ithaca.',

                    'poster_url':"http://localhost:5173/posters/the-odyssey.svg"
                    }
            )

            hall, created = Hall.objects.get_or_create(
                name = "IMAX"
            )

            now = timezone.localtime()
            start_time = (now + timedelta(days=1)).replace(hour=19, minute=30, second=0, microsecond=0)

            showtime, created = Showtime.objects.update_or_create(
                movie=movie,
                hall=hall,
                defaults={'start_time': start_time, 'price': Decimal("6.000")}
            )

            for row in "ABCDEF":
                for number in range(1, 11):
                    seat, created = Seat.objects.get_or_create(
                        hall=hall,
                        row = row,
                        number = number,
                    )

                    status = ShowtimeSeat.Status.AVAILABLE

                    if row == "B" and number == 1:
                        status = ShowtimeSeat.Status.HELD
                    elif row == "C" and number == 1:
                        status = ShowtimeSeat.Status.BOOKED

                    ShowtimeSeat.objects.get_or_create(
                        showtime=showtime,
                        seat=seat,
                        defaults={"status": status}
                    )
            self.stdout.write(self.style.SUCCESS(f"Demo ready: showtime {showtime.id} at {showtime.start_time}"))
