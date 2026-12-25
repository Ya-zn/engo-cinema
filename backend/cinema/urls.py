from django.urls import path
from .views import BookingView

urlpatterns = [
    path('api/showtimes/<int:showtime_id>/booking-view/', BookingView.as_view(), name="booking")
]