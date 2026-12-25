"""
Automated Backend, Security, Validation & ML Inference Test Suite.
Run from repo root: python -m unittest discover -s backend/tests -v
"""
import os
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone

TEST_DB_PATH = os.path.join(tempfile.gettempdir(), "loan_approval_unit_tests.db")
if os.path.exists(TEST_DB_PATH):
    os.remove(TEST_DB_PATH)

os.environ["DATABASE_URL"] = "sqlite:///" + TEST_DB_PATH.replace("\\", "/")

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from fastapi.testclient import TestClient  # noqa: E402
from jose import jwt  # noqa: E402

from database.db import SessionLocal, engine  # noqa: E402
from main import app  # noqa: E402
from models.db_models import Base, User  # noqa: E402
from routes.auth import ALGORITHM, SECRET_KEY  # noqa: E402

PRIME_PAYLOAD = {
    "person_age": 34,
    "person_income": 95000,
    "person_home_ownership": "MORTGAGE",
    "person_emp_length": 8,
    "loan_intent": "HOMEIMPROVEMENT",
    "loan_grade": "A",
    "loan_amnt": 10000,
    "loan_int_rate": 7.49,
    "cb_person_default_on_file": "N",
    "cb_person_cred_hist_length": 9,
}

RISKY_PAYLOAD = {
    "person_age": 23,
    "person_income": 28000,
    "person_home_ownership": "RENT",
    "person_emp_length": 1,
    "loan_intent": "MEDICAL",
    "loan_grade": "E",
    "loan_amnt": 12000,
    "loan_int_rate": 17.99,
    "cb_person_default_on_file": "Y",
    "cb_person_cred_hist_length": 2,
}


class LoanApprovalAPITestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client_cm = TestClient(app)
        cls.client = cls.client_cm.__enter__()

    @classmethod
    def tearDownClass(cls):
        cls.client_cm.__exit__(None, None, None)
        engine.dispose()
        if os.path.exists(TEST_DB_PATH):
            os.remove(TEST_DB_PATH)

    def setUp(self):
        Base.metadata.drop_all(bind=engine)
        Base.metadata.create_all(bind=engine)

    def _register_and_login(self, username: str, email: str, password: str = "StrongPass123"):
        reg = self.client.post(
            "/auth/register",
            json={"username": username, "email": email, "password": password},
        )
        self.assertEqual(reg.status_code, 201, reg.text)
        login = self.client.post(
            "/auth/login", json={"username": username, "password": password}
        )
        self.assertEqual(login.status_code, 200, login.text)
        token = login.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    def test_health_and_cors(self):
        r = self.client.get("/health")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.json()["model_loaded"])

        ok_cors = self.client.options(
            "/predict",
            headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "POST"},
        )
        self.assertEqual(ok_cors.headers.get("access-control-allow-origin"), "http://localhost:5173")

        bad_cors = self.client.options(
            "/predict",
            headers={"Origin": "http://evil.example.com", "Access-Control-Request-Method": "POST"},
        )
        self.assertIsNone(bad_cors.headers.get("access-control-allow-origin"))

    def test_auth_security_and_case_insensitive_uniqueness(self):
        # Unauthenticated requests must be rejected
        self.assertEqual(self.client.post("/predict", json=PRIME_PAYLOAD).status_code, 401)
        self.assertEqual(self.client.get("/history").status_code, 401)
        self.assertEqual(self.client.delete("/history/1").status_code, 401)

        # Clean 422 message without "Value error, " prefix
        bad_email = self.client.post(
            "/auth/register",
            json={"username": "alice", "email": "invalid-email", "password": "Password123"},
        )
        self.assertEqual(bad_email.status_code, 422)
        msg = bad_email.json()["detail"][0]["message"]
        self.assertNotIn("Value error,", msg)

        # Register Alice, then verify case-insensitive username & email collision
        self._register_and_login("Alice", "Alice@Example.com")
        dup_user = self.client.post(
            "/auth/register",
            json={"username": "alice", "email": "other@example.com", "password": "Password123"},
        )
        self.assertEqual(dup_user.status_code, 400)

        dup_email = self.client.post(
            "/auth/register",
            json={"username": "bob", "email": "alice@example.com", "password": "Password123"},
        )
        self.assertEqual(dup_email.status_code, 400)

        # Expired & tampered tokens rejected
        expired = jwt.encode(
            {"sub": "Alice", "user_id": 1, "exp": datetime.now(timezone.utc) - timedelta(minutes=1)},
            SECRET_KEY,
            algorithm=ALGORITHM,
        )
        self.assertEqual(
            self.client.get("/history", headers={"Authorization": f"Bearer {expired}"}).status_code,
            401,
        )
        tampered = jwt.encode(
            {"sub": "Alice", "user_id": 1, "exp": datetime.now(timezone.utc) + timedelta(minutes=5)},
            "wrong-secret",
            algorithm=ALGORITHM,
        )
        self.assertEqual(
            self.client.get("/history", headers={"Authorization": f"Bearer {tampered}"}).status_code,
            401,
        )

    def test_cross_field_validation_blocks_impossible_age_lengths(self):
        hdr = self._register_and_login("validator_user", "val@example.com")

        bad_emp = {**PRIME_PAYLOAD, "person_age": 20, "person_emp_length": 15}
        r_emp = self.client.post("/predict", json=bad_emp, headers=hdr)
        self.assertEqual(r_emp.status_code, 422)

        bad_cred = {**PRIME_PAYLOAD, "person_age": 20, "cb_person_cred_hist_length": 15}
        r_cred = self.client.post("/predict", json=bad_cred, headers=hdr)
        self.assertEqual(r_cred.status_code, 422)

    def test_predictions_and_per_user_history_isolation(self):
        hdr_a = self._register_and_login("user_a", "a@example.com")
        hdr_b = self._register_and_login("user_b", "b@example.com")

        r_prime = self.client.post("/predict", json=PRIME_PAYLOAD, headers=hdr_a)
        self.assertEqual(r_prime.status_code, 200)
        self.assertEqual(r_prime.json()["prediction"], "Approved")
        self.assertGreaterEqual(len(r_prime.json()["factors"]), 3)

        r_risky = self.client.post("/predict", json=RISKY_PAYLOAD, headers=hdr_a)
        self.assertEqual(r_risky.status_code, 200)
        self.assertEqual(r_risky.json()["prediction"], "Rejected")
        self.assertGreaterEqual(r_risky.json()["default_risk"], 0.5)

        hist_a = self.client.get("/history", headers=hdr_a).json()
        hist_b = self.client.get("/history", headers=hdr_b).json()
        self.assertEqual(len(hist_a), 2)
        self.assertEqual(len(hist_b), 0)

        rec_id = hist_a[0]["id"]
        self.assertEqual(self.client.delete(f"/history/{rec_id}", headers=hdr_b).status_code, 404)
        self.assertEqual(self.client.delete(f"/history/{rec_id}", headers=hdr_a).status_code, 200)
        self.assertEqual(len(self.client.get("/history", headers=hdr_a).json()), 1)

    def test_deactivated_user_rejected(self):
        hdr = self._register_and_login("temp_user", "temp@example.com")
        db = SessionLocal()
        try:
            u = db.query(User).filter(User.username == "temp_user").first()
            u.is_active = False
            db.commit()
        finally:
            db.close()
        self.assertEqual(self.client.get("/history", headers=hdr).status_code, 401)

    def test_model_info_endpoints(self):
        m = self.client.get("/model/metrics")
        self.assertEqual(m.status_code, 200)
        data = m.json()
        self.assertEqual(data["best_model"], "Random Forest")
        self.assertIn("confusion_matrix", data)
        self.assertGreater(len(data["roc_curve"]), 10)

        fi = self.client.get("/model/feature-importance")
        self.assertEqual(fi.status_code, 200)
        self.assertGreaterEqual(len(fi.json()), 10)

    def test_username_whitespace_and_password_byte_limits(self):
        # Whitespace-padded short username must fail min_length=3 after strip
        r_ws = self.client.post(
            "/auth/register",
            json={"username": "  a  ", "email": "ws@example.com", "password": "Password123"},
        )
        self.assertEqual(r_ws.status_code, 422)

        # Invalid characters in username must fail
        r_chars = self.client.post(
            "/auth/register",
            json={"username": "bad user!", "email": "chars@example.com", "password": "Password123"},
        )
        self.assertEqual(r_chars.status_code, 422)

        # Multi-byte UTF-8 password > 72 bytes must fail registration and never crash login
        emoji_pwd = "🔒" * 20  # 20 chars, 80 UTF-8 bytes
        r_emoji = self.client.post(
            "/auth/register",
            json={"username": "emoji_user", "email": "emoji@example.com", "password": emoji_pwd},
        )
        self.assertEqual(r_emoji.status_code, 422)

        self._register_and_login("norm_user", "norm@example.com")
        r_long_login = self.client.post(
            "/auth/login",
            json={"username": "norm_user", "password": "x" * 80},
        )
        self.assertEqual(r_long_login.status_code, 401)

    def test_infinite_and_huge_floats_rejected_with_422(self):
        import json as _json

        hdr = self._register_and_login("float_user", "float@example.com")
        huge = {**PRIME_PAYLOAD, "person_income": 1e308, "loan_amnt": 1e308}
        self.assertEqual(self.client.post("/predict", json=huge, headers=hdr).status_code, 422)

        raw_inf = _json.dumps({**PRIME_PAYLOAD, "person_income": 999999}).replace("999999", "1e309")
        r_inf = self.client.post(
            "/predict",
            content=raw_inf,
            headers={**hdr, "Content-Type": "application/json"},
        )
        self.assertEqual(r_inf.status_code, 422)

    def test_history_same_second_ordering_and_utc_timezone(self):
        hdr = self._register_and_login("order_user", "order@example.com")
        r1 = self.client.post("/predict", json=PRIME_PAYLOAD, headers=hdr)
        r2 = self.client.post("/predict", json=RISKY_PAYLOAD, headers=hdr)
        self.assertEqual(r1.status_code, 200)
        self.assertEqual(r2.status_code, 200)

        hist = self.client.get("/history", headers=hdr).json()
        self.assertEqual(len(hist), 2)
        self.assertGreater(hist[0]["id"], hist[1]["id"])
        for row in hist:
            ts = row["created_at"]
            self.assertTrue(
                ts.endswith("Z") or ts.endswith("+00:00"),
                f"Expected explicit UTC timezone suffix in created_at, got {ts!r}",
            )

    def test_counterfactual_factors_align_with_low_income_rejection(self):
        hdr = self._register_and_login("cf_user", "cf@example.com")
        low_inc_case = {
            "person_age": 24,
            "person_income": 10000,
            "person_home_ownership": "OWN",
            "person_emp_length": 0,
            "loan_intent": "VENTURE",
            "loan_grade": "B",
            "loan_amnt": 2500,
            "loan_int_rate": 8.5,
            "cb_person_default_on_file": "N",
            "cb_person_cred_hist_length": 3,
        }
        res = self.client.post("/predict", json=low_inc_case, headers=hdr)
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["prediction"], "Rejected")
        self.assertEqual(body["factors"][0]["impact"], "negative")
        self.assertTrue(any(f["impact"] == "negative" for f in body["factors"]))


if __name__ == "__main__":
    unittest.main()
