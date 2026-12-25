from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase


class ClientTests(APITestCase):
    fixtures = ["demo"]

    def test_preflight(self):
        for origin, allowed in [("http://localhost:5173", True), ("https://other.invalid", False)]:
            response = self.client.options(
                "/api/ascents/1/", HTTP_ORIGIN=origin,
                HTTP_ACCESS_CONTROL_REQUEST_METHOD="PATCH",
                HTTP_ACCESS_CONTROL_REQUEST_HEADERS="authorization,content-type")
            self.assertEqual(response.get("Access-Control-Allow-Origin"), origin if allowed else None)
            if allowed:
                self.assertIn("PATCH", response["Access-Control-Allow-Methods"])
                self.assertIn("authorization", response["Access-Control-Allow-Headers"])

    def test_profile_privileges(self):
        user = get_user_model().objects.create_user("reader")
        self.client.force_authenticate(user)
        response = self.client.patch("/auth/users/me/", {"email": "test@example.org", "is_staff": True})
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data["is_staff"])
        user.refresh_from_db()
        self.assertFalse(user.is_staff)
        self.assertEqual(user.email, "test@example.org")
        self.assertEqual(self.client.get("/api/warriors/choices/").status_code, 403)
        user.is_staff = True
        user.save()
        self.assertTrue(self.client.get("/auth/users/me/").data["is_staff"])
        self.assertEqual(self.client.get("/api/warriors/choices/").data[0]["name"], "Разведчик")
