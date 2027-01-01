from .serializers import LoginSerializer
from rest_framework.views import APIView
from django.contrib.auth import authenticate, login
from rest_framework.response import Response

class LoginView(APIView):

    def post(self, request):

        serializer =LoginSerializer(data=request.data)

        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        user = authenticate(request=request, **data)

        if user is None:
            return Response({"detail": "Invalid username or password"}, status=401)
        
        login(request, user)

        return Response({"username": user.username})