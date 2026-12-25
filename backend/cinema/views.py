from django.shortcuts import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import CatalogStatus, Showtime
from .serializers import BookingViewSerializer


class BookingView(APIView):

    def get(self, request, showtime_id):

        queryset = Showtime.objects.select_related("movie", "hall").prefetch_related("showtime_seats__seat").filter(movie__status=CatalogStatus.PUBLISHED)

        showtime = get_object_or_404(queryset, pk=showtime_id)
        
        serializer =BookingViewSerializer(showtime)

        return Response(serializer.data)
        