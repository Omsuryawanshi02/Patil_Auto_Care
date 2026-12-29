from datetime import datetime, timedelta, timezone
from tests.conftest import auth_header


def _next_tuesday_11am() -> str:
    now = datetime.now(timezone.utc)
    days_ahead = (1 - now.weekday()) % 7
    if days_ahead == 0:
        days_ahead = 7
    target = (now + timedelta(days=days_ahead)).replace(hour=11, minute=0, second=0, microsecond=0)
    return target.isoformat()


def test_online_booking_validation_capacity_and_conversion(client):
    # Monday slot -> 422
    now = datetime.now(timezone.utc)
    days_to_mon = (0 - now.weekday()) % 7 or 7
    mon_slot = (now + timedelta(days=days_to_mon)).replace(hour=11, minute=0, second=0, microsecond=0).isoformat()
    r_mon = client.post(
        "/api/public/bookings",
        json={
            "customer_name": "Kiran Patil",
            "phone": "9833333331",
            "contact_preference": "whatsapp",
            "registration_number": "MH15BK0001",
            "model": "Activa 6G",
            "service_type": "General Service",
            "complaints": "Routine check",
            "slot_at": mon_slot,
        },
    )
    assert r_mon.status_code == 422

    # Valid Tuesday 11am slot -> 4 bays max
    tue_slot = _next_tuesday_11am()
    booking_ids = []
    for i in range(4):
        r_ok = client.post(
            "/api/public/bookings",
            json={
                "customer_name": f"Rider {i}",
                "phone": f"984444444{i}",
                "contact_preference": "whatsapp",
                "registration_number": f"MH15BK00{i}",
                "model": "Jupiter 125",
                "service_type": "Oil Change",
                "complaints": "Oil change",
                "slot_at": tue_slot,
            },
        )
        assert r_ok.status_code == 201
        booking_ids.append(r_ok.json()["id"])

    # 5th booking in same hour -> 409 Conflict
    r_full = client.post(
        "/api/public/bookings",
        json={
            "customer_name": "Rider 5",
            "phone": "9844444449",
            "contact_preference": "whatsapp",
            "registration_number": "MH15BK0099",
            "model": "Access 125",
            "service_type": "Oil Change",
            "complaints": "Oil change",
            "slot_at": tue_slot,
        },
    )
    assert r_full.status_code == 409

    # Advisor converts first booking into a Job Card
    adv_hdrs = auth_header(client, "rekha", "advisor123")
    conv = client.post(
        f"/api/bookings/{booking_ids[0]}/convert",
        headers=adv_hdrs,
        json={"kilometres": 12000, "estimated_cost": 650},
    )
    assert conv.status_code == 201
    assert conv.json()["registration_number"] == "MH15BK000"


def test_loyalty_earn_and_redeem_flow(client):
    adv_hdrs = auth_header(client, "rekha", "advisor123")
    jobs = client.get("/api/jobs", headers=adv_hdrs).json()
    ready_job = next(j for j in jobs if j["status"] == "ready")

    # Deliver ready_job for Rs.500 UPI -> earns 5 loyalty points
    deliv = client.post(
        f"/api/jobs/{ready_job['id']}/deliver",
        headers=adv_hdrs,
        json={"final_amount": 500, "redeem_points": 0, "payments": [{"mode": "upi", "amount": 500}]},
    )
    assert deliv.status_code == 200

    loy = client.get(f"/api/loyalty/customer?phone={ready_job['phone']}", headers=adv_hdrs)
    assert loy.status_code == 200
    assert loy.json()["points_balance"] == 5

    # New job for same customer and redeem 5 points
    promised = (datetime.now(timezone.utc) + timedelta(hours=2)).isoformat()
    j2 = client.post(
        "/api/jobs",
        headers=adv_hdrs,
        json={
            "customer_name": ready_job["customer_name"],
            "phone": ready_job["phone"],
            "contact_preference": "calls_only",
            "registration_number": ready_job["registration_number"],
            "model": ready_job["model"],
            "kilometres": 32000,
            "service_type": "General Service",
            "complaints": "Checkup",
            "estimated_cost": 400,
            "promised_at": promised,
        },
    ).json()

    deliv2 = client.post(
        f"/api/jobs/{j2['id']}/deliver",
        headers=adv_hdrs,
        json={"final_amount": 395, "redeem_points": 5, "payments": [{"mode": "cash", "amount": 395}]},
    )
    assert deliv2.status_code == 200

    loy2 = client.get(f"/api/loyalty/customer?phone={ready_job['phone']}", headers=adv_hdrs)
    # 5 - 5 + 3 (from 395) = 3 points
    assert loy2.json()["points_balance"] == 3


def test_ai_chatbot_endpoint(client):
    r = client.post("/api/chat", json={"message": "What are your workshop hours?"})
    assert r.status_code == 200
    assert "9:30 AM" in r.json()["reply"]

    r_job = client.post(
        "/api/chat",
        json={"message": "Is my bike ready?", "public_token": "demo-pulsar-token-12345"},
    )
    assert r_job.status_code == 200
    assert "Pulsar 150" in r_job.json()["reply"]


def test_full_accounting_ledger_gst_and_rbac(client):
    adv_hdrs = auth_header(client, "rekha", "advisor123")
    owner_hdrs = auth_header(client, "sanjay", "owner123")

    # Advisor cannot access owner accounting summary -> 403
    assert client.get("/api/accounting/summary", headers=adv_hdrs).status_code == 403

    # Owner adds an expense
    exp = client.post(
        "/api/accounting/ledger",
        headers=owner_hdrs,
        json={
            "entry_type": "expense",
            "category": "parts_purchase",
            "amount": 1200,
            "mode": "upi",
            "description": "Purchased brake pads stock",
        },
    )
    assert exp.status_code == 201

    # Generate GST invoice for a job
    jobs = client.get("/api/jobs", headers=owner_hdrs).json()
    inv = client.post(f"/api/accounting/invoices/{jobs[0]['id']}", headers=owner_hdrs)
    assert inv.status_code == 201
    assert inv.json()["invoice_number"].startswith("INV-")

    summary = client.get("/api/accounting/summary", headers=owner_hdrs).json()
    assert summary["total_expense"] >= 1200
    assert summary["invoices_count"] >= 1
