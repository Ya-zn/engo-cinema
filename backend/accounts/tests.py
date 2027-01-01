from django.test import TestCase
from rest_framework.test import APITestCase
from .models import User
class LoginTest(APITestCase):

    def setUp(self):

        self.user = User.objects.create_user(
            "Mohammad", 
            password="test-pass-123"
        )

    def test_login_seccessfly(self):
        response = self.client.post(
        "/api/auth/login/",
        {"username":"Mohammad", "password":"test-pass-123"},
        format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"username":"Mohammad"})
        self.assertIn("sessionid", response.cookies)


    def test_login_no_session(self):
        response = self.client.post(
        "/api/auth/login/",
        {"username":"Mohammad", "password":"test-pass-134"},
        format="json",
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json(), {"detail":"Invalid username or password"})
        self.assertNotIn("sessionid", response.cookies)


    def test_login_wrong_username(self):
        right_name = self.client.post(
        "/api/auth/login/",
        {"username":"Mohammad", "password":"test-pass-12223"},
        format="json",
        )
        wrong_name = self.client.post(
        "/api/auth/login/",
        {"username":"Ali", "password":"test-pass-123"},
        format="json",
        )

        self.assertEqual(wrong_name.status_code, right_name.status_code)
        self.assertEqual(wrong_name.json(), right_name.json())


    def test_login_messing_field(self):
        response = self.client.post(
        "/api/auth/login/",
        {"username":"Mohammad"},
        format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertNotIn("sessionid", response.cookies)
        self.assertIn("password", response.json())