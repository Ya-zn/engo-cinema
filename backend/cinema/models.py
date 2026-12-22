from django.db import models
from django.db.models import Q


class CatalogStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    PUBLISHED = "published", "Published"
    ARCHIVED = "archived", "Archived"


class Movie(models.Model):


    title = models.CharField(max_length=255)

    overview = models.TextField(blank=True)

    runtime_minutes = models.PositiveIntegerField(
        null=True,
        blank=True
    )
    
    poster_url = models.URLField(blank=True)

    tmdb_id = models.PositiveIntegerField(
        unique=True,
        null=True,
        blank=True
    )

    status = models.CharField(
        max_length=10,
        choices=CatalogStatus.choices,
        default=CatalogStatus.DRAFT
    )


    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(runtime_minutes__gte=1)
                    | Q(runtime_minutes__isnull=True)
                ),
                name="movie_runtime_should_be_positive_or_null",
            ),
            models.CheckConstraint(
                condition=(
                    Q(status=CatalogStatus.DRAFT)
                    | Q(runtime_minutes__isnull=False)
                ),
                name="movie_non_draft_requires_runtime",
            ),
        ]

    def __str__(self):
        return f"{self.title}"
    

class Hall(models.Model):
    
    name = models.CharField(max_length=30, unique=True)
    
    def __str__(self):
        return self.name
    
class Seat(models.Model):
    
    hall = models.ForeignKey(
        Hall,
        on_delete=models.CASCADE,
        related_name="seats"
    )
    
    number = models.PositiveSmallIntegerField()
    
    row = models.CharField(max_length=2)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields= ["hall","number", "row"],
                name="every_seat_is_unique"
            ),
        ]
        
    def __str__(self):
        return f"{self.row}{self.number}"


class Showtime(models.Model):
    
    class ShowtimeExperience(models.TextChoices):
        REGULAR = "regular", "Regular"
        VIP = "vip", "VIP"
    
    movie = models.ForeignKey(
        Movie,
        on_delete=models.PROTECT,
        related_name="showtimes"
    )
    
    hall = models.ForeignKey(
        Hall,
        on_delete=models.PROTECT,
        related_name="showtimes"
    )
    
    start_time = models.DateTimeField()
    
    price = models.DecimalField(max_digits=6, decimal_places=3)
    
    experience = models.CharField(
        max_length=20,
        choices=ShowtimeExperience.choices,
        default=ShowtimeExperience.REGULAR,
    )

    class Meta:
        constraints =[
            models.CheckConstraint(
                condition=Q(price__gt=0),
                name="showtime_price_gt_0",
            )
        ]
    
    def __str__(self):
        return f"{self.movie} ({self.hall} at {self.start_time})"
    

class ShowtimeSeat(models.Model):
    
    class Status(models.TextChoices):
        AVAILABLE = 'available', 'Available'
        HELD = 'held', 'Held'
        BOOKED = 'booked', 'Booked'
    
    showtime = models.ForeignKey(
        Showtime,
        on_delete=models.CASCADE,
        related_name="showtime_seats"
    )
    
    seat = models.ForeignKey(
        Seat,
        on_delete=models.PROTECT,
        related_name="showtime_seats"
    )
    
    status = models.CharField(
        max_length=9,
        choices=Status.choices,
        default=Status.AVAILABLE
    )
    
    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields= ["showtime", "seat"],
                name="every_showtime_has_unique_seat"
            ),
        ]
        
    def __str__(self):
        return f"{self.showtime}-{self.seat}({self.status})"
    
    
    