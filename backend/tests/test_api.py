from datetime import datetime, timedelta, timezone
from tests.conftest import auth_header


def test_customer_cannot_see_another_job(client):
    advisor_hdrs = auth_header(client, "rekha", "advisor123")
    promised = (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat()

    j1 = client.post(
        "/api/jobs",
        headers=advisor_hdrs,
        json={
            "customer_name": "Test User One",
            "phone": "9811111111",
            "contact_preference": "whatsapp",
            "registration_number": "MH15ZZ1111",
            "model": "Activa 5G",
            "kilometres": 5000,
            "service_type": "General Service",
            "complaints": "Oil check",
            "estimated_cost": 500,
            "promised_at": promised,
        },
    ).json()

    j2 = client.post(
        "/api/jobs",
        headers=advisor_hdrs,
        json={
            "customer_name": "Test User Two",
            "phone": "9822222222",
            "contact_preference": "calls_only",
            "registration_number": "MH15ZZ2222",
            "model": "Access 125",
            "kilometres": 8000,
            "service_type": "Brake & Clutch",
            "complaints": "Brake pad check",
            "estimated_cost": 400,
            "promised_at": promised,
        },
    ).json()

    mech_hdrs = auth_header(client, "imran", "mech123")
    ew_j2 = client.post(
        f"/api/jobs/{j2['id']}/extra-work",
        headers=mech_hdrs,
        json={"description": "Clutch cable", "estimated_price": 250},
    ).json()

    # Customer 1 can see own job
    r_own = client.get(f"/api/public/jobs/{j1['public_token']}")
    assert r_own.status_code == 200
    assert r_own.json()["job_number"] == j1["job_number"]

    # Customer 1 cannot use own token to decide Customer 2's extra work
    r_cross = client.post(
        f"/api/public/jobs/{j1['public_token']}/extra-work/{ew_j2['id']}/decision",
        json={"decision": "approved"},
    )
    assert r_cross.status_code == 404

    # Invalid token returns 404
    assert client.get("/api/public/jobs/nonexistent-token-999").status_code == 404


def test_extra_work_cannot_start_without_approval(client):
    mech_hdrs = auth_header(client, "imran", "mech123")
    jobs = client.get("/api/jobs", headers=mech_hdrs).json()
    job_id = jobs[0]["id"]

    ew_resp = client.post(
        f"/api/jobs/{job_id}/extra-work",
        headers=mech_hdrs,
        json={"description": "Rear tyre valve replacement", "estimated_price": 180},
    )
    assert ew_resp.status_code == 201
    ew = ew_resp.json()

    # Attempt to start before approval -> 409 Conflict
    start_fail = client.patch(f"/api/extra-work/{ew['id']}/start", headers=mech_hdrs)
    assert start_fail.status_code == 409
    assert "without customer approval" in start_fail.json()["detail"].lower()

    # Approve via phone by advisor
    advisor_hdrs = auth_header(client, "rekha", "advisor123")
    approve_resp = client.post(
        f"/api/extra-work/{ew['id']}/decision",
        headers=advisor_hdrs,
        json={"decision": "approved", "method": "phone"},
    )
    assert approve_resp.status_code == 200
    assert approve_resp.json()["approval_status"] == "approved"

    # Now start succeeds -> 200
    start_ok = client.patch(f"/api/extra-work/{ew['id']}/start", headers=mech_hdrs)
    assert start_ok.status_code == 200
    assert start_ok.json()["work_started"] is True


def test_rbac_enforcement(client):
    # Unauthenticated -> 401
    assert client.get("/api/jobs").status_code == 401

    # Advisor cannot view owner dashboard or monthly report -> 403
    advisor_hdrs = auth_header(client, "rekha", "advisor123")
    assert client.get("/api/owner/dashboard", headers=advisor_hdrs).status_code == 403
    assert client.get("/api/owner/reports/monthly", headers=advisor_hdrs).status_code == 403

    # Head mechanic cannot create a job card -> 403
    mech_hdrs = auth_header(client, "imran", "mech123")
    r_create = client.post(
        "/api/jobs",
        headers=mech_hdrs,
        json={
            "customer_name": "X",
            "phone": "9800000099",
            "contact_preference": "whatsapp",
            "registration_number": "MH15XX9999",
            "model": "Dio",
            "kilometres": 100,
            "service_type": "Oil Change",
            "complaints": "Oil",
            "estimated_cost": 300,
            "promised_at": datetime.now(timezone.utc).isoformat(),
        },
    )
    assert r_create.status_code == 403


def test_returning_vehicle_lookup(client):
    advisor_hdrs = auth_header(client, "rekha", "advisor123")
    r_found = client.get("/api/vehicles/lookup?reg=MH15XX0001", headers=advisor_hdrs)
    assert r_found.status_code == 200
    data = r_found.json()
    assert data["found"] is True
    assert data["customer"]["name"] == "Rahul Deshmukh"

    r_missing = client.get("/api/vehicles/lookup?reg=MH15NOTFOUND", headers=advisor_hdrs)
    assert r_missing.status_code == 200
    assert r_missing.json()["found"] is False


def test_out_of_stock_part_flags_job(client):
    mech_hdrs = auth_header(client, "imran", "mech123")
    parts = client.get("/api/parts", headers=mech_hdrs).json()
    zero_part = next(p for p in parts if p["quantity"] == 0)

    jobs = client.get("/api/jobs", headers=mech_hdrs).json()
    open_job = next(j for j in jobs if j["status"] == "in_progress" and not j["waiting_for_part"])

    jp_resp = client.post(
        f"/api/jobs/{open_job['id']}/parts",
        headers=mech_hdrs,
        json={"part_id": zero_part["id"], "quantity_used": 1, "note": "Need pad"},
    )
    assert jp_resp.status_code == 201
    assert jp_resp.json()["out_of_stock_event"] is True

    job_detail = client.get(f"/api/jobs/{open_job['id']}", headers=mech_hdrs).json()
    assert job_detail["waiting_for_part"] is True


def test_split_payment_and_udhaar_settlement(client):
    advisor_hdrs = auth_header(client, "rekha", "advisor123")
    jobs = client.get("/api/jobs", headers=advisor_hdrs).json()
    ready_job = next(j for j in jobs if j["status"] == "ready")

    # Mismatched sum -> 422
    bad_deliver = client.post(
        f"/api/jobs/{ready_job['id']}/deliver",
        headers=advisor_hdrs,
        json={"final_amount": 500, "payments": [{"mode": "upi", "amount": 300}]},
    )
    assert bad_deliver.status_code == 422

    # Valid split payment: 300 cash + 200 udhaar
    ok_deliver = client.post(
        f"/api/jobs/{ready_job['id']}/deliver",
        headers=advisor_hdrs,
        json={
            "final_amount": 500,
            "payments": [{"mode": "cash", "amount": 300}, {"mode": "udhaar", "amount": 200}],
        },
    )
    assert ok_deliver.status_code == 200
    assert ok_deliver.json()["status"] == "delivered"

    # Over-settlement -> 422
    over = client.post(
        f"/api/payments/udhaar/{ready_job['id']}/settle",
        headers=advisor_hdrs,
        json={"mode": "upi", "amount": 300},
    )
    assert over.status_code == 422

    # Exact settlement -> 201
    settle = client.post(
        f"/api/payments/udhaar/{ready_job['id']}/settle",
        headers=advisor_hdrs,
        json={"mode": "upi", "amount": 200},
    )
    assert settle.status_code == 201


def test_owner_dashboard_and_csv_report(client):
    owner_hdrs = auth_header(client, "sanjay", "owner123")
    dash = client.get("/api/owner/dashboard", headers=owner_hdrs)
    assert dash.status_code == 200
    body = dash.json()
    assert "ongoing_today" in body
    assert "pending_udhaar_amount" in body

    month = datetime.now(timezone.utc).strftime("%Y-%m")
    csv_resp = client.get(f"/api/owner/reports/monthly/csv?month={month}", headers=owner_hdrs)
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp.headers["content-type"]
    assert "Jobs Completed" in csv_resp.text
