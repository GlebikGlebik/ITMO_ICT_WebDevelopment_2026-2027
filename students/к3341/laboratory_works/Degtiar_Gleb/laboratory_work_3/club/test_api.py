from io import StringIO
from secrets import token_urlsafe

from django.contrib.auth import get_user_model
from django.core.management import call_command
from rest_framework.test import APITestCase

from practice.models import Car, License, Owner, Ownership


class ApiTests(APITestCase):
    fixtures = ["demo"]

    def setUp(self):
        self.staff = get_user_model().objects.create_user("guide", is_staff=True)
        self.client.force_login(self.staff)

    def test_browser_pages(self):
        for url in ("/api/", "/api/ascents/", "/api/clubs/1/", "/api/warriors/1/",
                    "/api/analytics/report/?start=2026-06-01&end=2026-06-30"):
            with self.subTest(url=url):
                response = self.client.get(url, HTTP_ACCEPT="text/html")
                self.assertContains(response, "Django REST framework")
        self.assertContains(self.client.get("/api/clubs/", HTTP_ACCEPT="text/html"), "POST")

    def test_regular_user_and_tokens(self):
        self.client.logout()
        data = {"username": "visitor", "password": token_urlsafe(24)}
        self.assertEqual(self.client.post("/auth/users/", data).status_code, 201)
        token = self.client.post("/auth/token/login/", data).data["auth_token"]
        self.client.credentials(HTTP_AUTHORIZATION="Token " + token)
        self.assertEqual(self.client.get("/auth/users/me/").data["username"], "visitor")
        for path in ("clubs", "analytics/visitors", "warriors"):
            self.assertEqual(self.client.get(f"/api/{path}/").status_code, 403)
        self.assertEqual(self.client.post("/auth/token/logout/").status_code, 204)
        self.assertEqual(self.client.get("/auth/users/me/").status_code, 401)

    def test_crud(self):
        samples = {
            "clubs": dict(name="Альпы", country="Италия", city="Турин", contact="Иван",
                          email="club@example.org", phone="+39000"),
            "climbers": dict(name="Иван", address="Турин", club=1),
            "mountains": dict(name="Монблан", height=4806, country="Франция", region="Альпы"),
            "ascents": dict(group_name="Старт", mountain=1, organizer=1, route="Юг",
                            planned_duration="1 00:00:00", planned_start="2026-07-01T10:00:00Z",
                            planned_end="2026-07-02T10:00:00Z"),
            "participations": dict(ascent=2, climber=2),
            "warriors": dict(name="Тор", race="Человек", level=2, profession=1, skills=[1]),
        }
        for resource, data in samples.items():
            with self.subTest(resource=resource):
                path = f"/api/{resource}/"
                self.assertEqual(self.client.get(path).status_code, 200)
                response = self.client.post(path, data, format="json")
                self.assertEqual(response.status_code, 201, response.data)
                url = f"{path}{response.data['id']}/"
                self.assertEqual(self.client.get(url).status_code, 200)
                self.assertEqual(self.client.put(url, data, format="json").status_code, 200)
                key = next(iter(data))
                patch = {key: data[key]}
                self.assertEqual(self.client.patch(url, patch, format="json").status_code, 200)
                self.assertEqual(self.client.delete(url).status_code, 204)
                self.assertEqual(self.client.get(url).status_code, 404)

    def test_constraints(self):
        self.assertEqual(self.client.delete("/api/clubs/1/").status_code, 409)
        self.assertEqual(self.client.post("/api/participations/", {"ascent": 1, "climber": 1}).status_code, 400)
        for data in ({"planned_duration": "00:00:00"}, {"actual_end": "2025-01-01T00:00:00Z"},
                     {"actual_end": None}):
            self.assertEqual(self.client.patch("/api/ascents/1/", data, format="json").status_code, 400)

    def test_period(self):
        path = "/api/analytics/groups/"
        day = "2026-06-03"
        self.assertEqual(len(self.client.get(path, {"start": day, "end": day}).data), 1)
        self.assertEqual(self.client.get(path, {"start": day, "end": "2026-06-01"}).status_code, 400)
        self.assertEqual(self.client.get("/api/analytics/report/", {
            "start": "2026-06-04", "end": "2026-06-10"}).data["total_participations"], 0)

    def test_warrior_actions(self):
        for action, field in (("skills", "skills"), ("professions", "profession")):
            data = self.client.get(f"/api/warriors/{action}/").data[0][field]
            self.assertIsInstance(data if field == "profession" else data[0], dict)

    def test_practice_twice(self):
        for _ in range(2):
            call_command("practice31", stdout=StringIO())
            self.assertEqual([model.objects.count() for model in (Owner, Car, License, Ownership)],
                             [7, 6, 7, 13])
