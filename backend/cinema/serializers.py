from rest_framework import serializers

from .models import Hall, Movie, Showtime, ShowtimeSeat

class MovieSerializer(serializers.ModelSerializer):
    class Meta:
        model = Movie
        fields = ["title", "overview", "runtime_minutes", "poster_url"]


class HallSerializer(serializers.ModelSerializer):
    class Meta:
        model = Hall
        fields = ["name"]


class ShowtimeSeatSerializer(serializers.ModelSerializer):
    row = serializers.CharField(source="seat.row", read_only=True)
    number = serializers.IntegerField(source="seat.number", read_only=True)

    class Meta:
        model = ShowtimeSeat
        fields = ["id", "row", "number", "status"]

class BookingViewSerializer(serializers.ModelSerializer):
    movie = MovieSerializer(read_only=True)
    hall = HallSerializer(read_only=True)
    seats = ShowtimeSeatSerializer(source="showtime_seats", many=True, read_only=True)

    class Meta:
        model = Showtime
        fields = ["id", "movie", "hall", "seats", "price", "experience","start_time"]