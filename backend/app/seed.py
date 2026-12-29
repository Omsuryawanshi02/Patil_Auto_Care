from datetime import datetime, timedelta, timezone
from decimal import Decimal
import secrets
from sqlalchemy.orm import Session

from .auth import hash_password
from .database import Base, SessionLocal, engine
from .models import (
    ContactAttempt,
    Customer,
    ExtraWork,
    Job,
    JobPart,
    Part,
    Payment,
    StatusHistory,
    User,
    Vehicle,
)


def seed_database(db: Session) -> None:
    """Populate clearly fictional sample data for Patil Auto Care if empty."""
    if db.query(User).count() > 0:
        return

    now = datetime.now(timezone.utc)
    today_prefix = now.strftime("%Y%m%d")

    # Staff accounts
    owner = User(name="Sanjay Patil", username="sanjay", password_hash=hash_password("owner123"), role="owner")
    advisor = User(name="Rekha Jadhav", username="rekha", password_hash=hash_password("advisor123"), role="advisor")
    head_mech = User(name="Imran Shaikh", username="imran", password_hash=hash_password("mech123"), role="head_mechanic")
    mech_1 = User(name="Ramesh Pawar", username="ramesh", password_hash=hash_password("mech123"), role="mechanic")
    mech_2 = User(name="Vikas Shinde", username="vikas", password_hash=hash_password("mech123"), role="mechanic")
    mech_3 = User(name="Sachin More", username="sachin", password_hash=hash_password("mech123"), role="mechanic")
    db.add_all([owner, advisor, head_mech, mech_1, mech_2, mech_3])
    db.flush()

    # Parts inventory
    p_oil = Part(name="Engine Oil 10W30 (1L)", sku="OIL-10W30", quantity=18, low_stock_threshold=6, unit_price=Decimal("380.00"))
    p_pad = Part(name="Front Brake Pad (Scooter)", sku="BRK-PAD-01", quantity=0, low_stock_threshold=4, unit_price=Decimal("320.00"))
    p_filter = Part(name="Air Filter Element", sku="AIR-FLT-02", quantity=3, low_stock_threshold=5, unit_price=Decimal("210.00"))
    p_plug = Part(name="Spark Plug Standard", sku="SPK-PLG-01", quantity=14, low_stock_threshold=5, unit_price=Decimal("140.00"))
    db.add_all([p_oil, p_pad, p_filter, p_plug])
    db.flush()

    # Clearly fictional customers & vehicles
    c1 = Customer(name="Rahul Deshmukh", phone="9800000001", contact_preference="whatsapp")
    c2 = Customer(name="Sneha Kulkarni", phone="9800000002", contact_preference="whatsapp")
    c3 = Customer(name="Mahesh Joshi", phone="9800000003", contact_preference="calls_only")
    c4 = Customer(name="Anita Kale", phone="9800000004", contact_preference="whatsapp")
    db.add_all([c1, c2, c3, c4])
    db.flush()

    v1 = Vehicle(customer_id=c1.id, registration_number="MH15XX0001", model="Activa 6G")
    v2 = Vehicle(customer_id=c2.id, registration_number="MH15XX0002", model="Pulsar 150")
    v3 = Vehicle(customer_id=c3.id, registration_number="MH15XX0003", model="Splendor Plus")
    v4 = Vehicle(customer_id=c4.id, registration_number="MH15XX0004", model="Jupiter 125")
    db.add_all([v1, v2, v3, v4])
    db.flush()

    # Job 1: In progress on Bay 1
    j1 = Job(
        job_number=f"PAC-{today_prefix}-001",
        public_token=secrets.token_urlsafe(16),
        customer_id=c1.id,
        vehicle_id=v1.id,
        created_by=advisor.id,
        assigned_mechanic_id=mech_1.id,
        bay_number=1,
        kilometres=14200,
        service_type="General Service",
        complaints="Routine servicing and engine oil change",
        estimated_cost=Decimal("850.00"),
        promised_at=now + timedelta(hours=2),
        status="in_progress",
    )

    # Job 2: Waiting for BOTH approval and part, already past promised time (late)
    j2 = Job(
        job_number=f"PAC-{today_prefix}-002",
        public_token="demo-pulsar-token-12345",
        customer_id=c2.id,
        vehicle_id=v2.id,
        created_by=advisor.id,
        assigned_mechanic_id=mech_2.id,
        bay_number=2,
        kilometres=24500,
        service_type="Brake & Clutch",
        complaints="Front brake squeaking and weak stopping power",
        estimated_cost=Decimal("600.00"),
        promised_at=now - timedelta(minutes=30),
        status="in_progress",
        waiting_for_approval=True,
        waiting_for_part=True,
        waiting_part_reason="Front Brake Pad (Scooter) out of stock",
    )

    # Job 3: Ready for pickup (calls_only customer)
    j3 = Job(
        job_number=f"PAC-{today_prefix}-003",
        public_token=secrets.token_urlsafe(16),
        customer_id=c3.id,
        vehicle_id=v3.id,
        created_by=advisor.id,
        assigned_mechanic_id=mech_3.id,
        bay_number=3,
        kilometres=31000,
        service_type="Oil Change",
        complaints="Engine oil change and chain tightening",
        estimated_cost=Decimal("520.00"),
        promised_at=now + timedelta(minutes=45),
        status="ready",
        ready_at=now - timedelta(minutes=10),
    )

    # Job 4: Delivered earlier with partial Udhaar
    j4 = Job(
        job_number=f"PAC-{today_prefix}-004",
        public_token=secrets.token_urlsafe(16),
        customer_id=c4.id,
        vehicle_id=v4.id,
        created_by=advisor.id,
        assigned_mechanic_id=mech_1.id,
        bay_number=4,
        kilometres=9800,
        service_type="General Service",
        complaints="Starting trouble in morning",
        estimated_cost=Decimal("900.00"),
        final_amount=Decimal("950.00"),
        promised_at=now - timedelta(hours=3),
        status="delivered",
        ready_at=now - timedelta(hours=2, minutes=30),
        delivered_at=now - timedelta(hours=2),
    )
    db.add_all([j1, j2, j3, j4])
    db.flush()

    # Extra work pending approval on Job 2
    ew2 = ExtraWork(
        job_id=j2.id,
        description="Front brake disc pad & caliper cleaning",
        estimated_price=Decimal("450.00"),
        approval_status="pending",
    )
    db.add(ew2)

    # Contact attempt on Job 2
    ca2 = ContactAttempt(
        job_id=j2.id,
        attempted_by=advisor.id,
        outcome="no_answer",
        note="Called once, no answer; WhatsApp link sent",
    )
    db.add(ca2)

    # Out of stock event on Job 2
    jp2 = JobPart(
        job_id=j2.id,
        part_id=p_pad.id,
        quantity_used=1,
        out_of_stock_event=True,
        note="Needed for front brake",
    )
    db.add(jp2)

    # Payments on Job 4 (500 UPI + 450 Udhaar)
    db.add_all([
        Payment(job_id=j4.id, amount=Decimal("500.00"), mode="upi", is_settlement=False, recorded_by=advisor.id),
        Payment(job_id=j4.id, amount=Decimal("450.00"), mode="udhaar", is_settlement=False, recorded_by=advisor.id),
    ])

    # Status history
    db.add_all([
        StatusHistory(job_id=j1.id, old_status=None, new_status="received", changed_by=advisor.id, note="Job created"),
        StatusHistory(job_id=j1.id, old_status="received", new_status="in_progress", changed_by=head_mech.id, note="Assigned Bay 1"),
        StatusHistory(job_id=j2.id, old_status=None, new_status="received", changed_by=advisor.id, note="Job created"),
        StatusHistory(job_id=j3.id, old_status="in_progress", new_status="ready", changed_by=head_mech.id, note="Done"),
        StatusHistory(job_id=j4.id, old_status="ready", new_status="delivered", changed_by=advisor.id, note="Delivered with partial udhaar"),
    ])

    db.commit()


if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as session:
        seed_database(session)
        print("Database initialized and seeded with fictional Patil Auto Care data.")
