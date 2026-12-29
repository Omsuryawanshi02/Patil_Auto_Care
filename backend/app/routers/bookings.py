from datetime import datetime, timezone
import secrets
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..auth import require_roles
from ..database import get_db
from ..helpers import serialize_job_detail
from ..models import Booking, Customer, Job, StatusHistory, User, Vehicle
from ..schemas import BookingConvertRequest, BookingCreate, BookingOut, BookingStatusUpdate, JobDetailOut

router = APIRouter(prefix="/api", tags=["Online Booking"])


def _generate_booking_code(db: Session) -> str:
    today = datetime.now(timezone.utc).strftime("%Y%m%d")
    prefix = f"PAC-BK-{today}-"
    count = db.query(Booking).filter(Booking.booking_code.like(f"{prefix}%")).count()
    return f"{prefix}{count + 1:03d}"


def _validate_workshop_slot(slot_at: datetime) -> None:
    # Convert to IST (+05:30) or check local wall clock
    # Operating hours: Tuesday (1) to Sunday (6), 9:30 am to 7:30 pm (closed Monday = 0)
    if slot_at.weekday() == 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Workshop is closed on Mondays. Please pick Tuesday–Sunday.",
        )
    minutes = slot_at.hour * 60 + slot_at.minute
    if minutes < (9 * 60 + 30) or minutes > (19 * 60 + 30):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Booking time must be between 9:30 AM and 7:30 PM.",
        )


@router.post("/public/bookings", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create_public_booking(payload: BookingCreate, db: Session = Depends(get_db)):
    _validate_workshop_slot(payload.slot_at)

    # Check 4-bay capacity for the same hour window
    slot_hour_start = payload.slot_at.replace(minute=0, second=0, microsecond=0)
    same_hour_count = (
        db.query(Booking)
        .filter(
            Booking.status.in_(["pending", "confirmed"]),
            Booking.slot_at >= slot_hour_start,
        )
        .all()
    )
    in_hour = [
        b for b in same_hour_count
        if (b.slot_at.replace(tzinfo=None) if b.slot_at.tzinfo else b.slot_at).replace(minute=0, second=0, microsecond=0)
        == slot_hour_start.replace(tzinfo=None)
    ]
    if len(in_hour) >= 4:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="All 4 service bays are booked for this hour. Please choose another slot.",
        )

    booking = Booking(
        booking_code=_generate_booking_code(db),
        customer_name=payload.customer_name.strip(),
        phone=payload.phone,
        contact_preference=payload.contact_preference,
        registration_number=payload.registration_number,
        model=payload.model.strip(),
        service_type=payload.service_type.strip(),
        complaints=payload.complaints.strip(),
        slot_at=payload.slot_at,
        status="pending",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


@router.get("/bookings", response_model=list[BookingOut])
def list_bookings(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("advisor", "owner")),
):
    return db.query(Booking).order_by(Booking.slot_at.asc()).all()


@router.patch("/bookings/{booking_id}/status", response_model=BookingOut)
def update_booking_status(
    booking_id: str,
    payload: BookingStatusUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("advisor", "owner")),
):
    booking = db.get(Booking, booking_id)
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    if booking.status == "converted":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Booking is already converted to a job card")

    booking.status = payload.status
    db.commit()
    db.refresh(booking)
    return booking


@router.post("/bookings/{booking_id}/convert", response_model=JobDetailOut, status_code=status.HTTP_201_CREATED)
def convert_booking_to_job(
    booking_id: str,
    payload: BookingConvertRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("advisor", "owner")),
):
    booking = db.get(Booking, booking_id)
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    if booking.status == "converted" and booking.job_id:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Booking already converted")

    customer = db.query(Customer).filter(Customer.phone == booking.phone).first()
    if not customer:
        customer = Customer(
            name=booking.customer_name,
            phone=booking.phone,
            contact_preference=booking.contact_preference,
        )
        db.add(customer)
        db.flush()

    vehicle = db.query(Vehicle).filter(Vehicle.registration_number == booking.registration_number).first()
    if not vehicle:
        vehicle = Vehicle(
            customer_id=customer.id,
            registration_number=booking.registration_number,
            model=booking.model,
        )
        db.add(vehicle)
        db.flush()

    today = datetime.now(timezone.utc).strftime("%Y%m%d")
    prefix = f"PAC-{today}-"
    count = db.query(Job).filter(Job.job_number.like(f"{prefix}%")).count()
    job_number = f"{prefix}{count + 1:03d}"

    job = Job(
        job_number=job_number,
        public_token=secrets.token_urlsafe(16),
        customer_id=customer.id,
        vehicle_id=vehicle.id,
        created_by=current_user.id,
        kilometres=payload.kilometres,
        service_type=booking.service_type,
        complaints=booking.complaints,
        estimated_cost=payload.estimated_cost,
        promised_at=booking.slot_at,
        status="received",
    )
    db.add(job)
    db.flush()

    db.add(
        StatusHistory(
            job_id=job.id,
            old_status=None,
            new_status="received",
            changed_by=current_user.id,
            note=f"Converted from online booking {booking.booking_code}",
        )
    )
    booking.status = "converted"
    booking.job_id = job.id
    db.commit()
    db.refresh(job)
    return serialize_job_detail(job)
