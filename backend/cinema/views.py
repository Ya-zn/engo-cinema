from django.shortcuts import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Prefetch
from .models import CatalogStatus, Showtime, ShowtimeSeat
from .serializers import BookingViewSerializer


class BookingView(APIView):

    def get(self, request, showtime_id):

        showtime_seats = ShowtimeSeat.objects.select_related("seat").order_by("seat__row", "seat__number")
              
        queryset = (
            Showtime.objects
            .select_related("movie", "hall")
            .prefetch_related(
                Prefetch("showtime_seats", queryset=showtime_seats)
            )
            .filter(movie__status=CatalogStatus.PUBLISHED)
        )

        showtime = get_object_or_404(queryset, pk=showtime_id)
        
        serializer =BookingViewSerializer(showtime)

        return Response(serializer.data)
        