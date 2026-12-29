from datetime import datetime, timezone
import secrets
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from ..auth import require_roles
from ..database import get_db
from ..helpers import compute_is_late, serialize_job_detail, serialize_job_summary
from ..models import ContactAttempt, Customer, Job, StatusHistory, User, Vehicle
from ..schemas import (
    ContactAttemptCreate,
    ContactAttemptOut,
    DisputeUpdate,
    JobAssignRequest,
    JobCreate,
    JobDetailOut,
    JobStatusUpdate,
    JobSummaryOut,
)

router = APIRouter(prefix="/api/jobs", tags=["Jobs"])


def _generate_job_number(db: Session) -> str:
    today = datetime.now(timezone.utc).strftime("%Y%m%d")
    prefix = f"PAC-{today}-"
    count = db.query(Job).filter(Job.job_number.like(f"{prefix}%")).count()
    return f"{prefix}{count + 1:03d}"


@router.get("", response_model=list[JobSummaryOut])
def list_jobs(
    q: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    filter_mode: str | None = Query(default=None, alias="filter"),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner", "advisor", "head_mechanic", "mechanic")),
):
    query = db.query(Job).join(Customer).join(Vehicle)

    if q:
        term = q.strip().upper().replace(" ", "")
        phone_term = q.strip()
        query = query.filter(
            or_(
                Vehicle.registration_number.ilike(f"%{term}%"),
                Customer.phone.ilike(f"%{phone_term}%"),
                Customer.name.ilike(f"%{phone_term}%"),
                Job.job_number.ilike(f"%{phone_term}%"),
            )
        )

    if status_filter:
        query = query.filter(Job.status == status_filter)

    jobs = query.order_by(Job.created_at.desc()).all()
    summaries = [serialize_job_summary(j) for j in jobs]

    if filter_mode == "late":
        summaries = [s for s in summaries if s.is_late]
    elif filter_mode == "waiting":
        summaries = [s for s in summaries if s.waiting_for_approval or s.waiting_for_part]
    elif filter_mode == "ready":
        summaries = [s for s in summaries if s.status == "ready"]
    elif filter_mode == "ongoing":
        summaries = [s for s in summaries if s.status in ("received", "in_progress")]

    return summaries


@router.post("", response_model=JobDetailOut, status_code=status.HTTP_201_CREATED)
def create_job(
    payload: JobCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("advisor", "owner")),
):
    customer = db.query(Customer).filter(Customer.phone == payload.phone).first()
    if not customer:
        customer = Customer(
            name=payload.customer_name.strip(),
            phone=payload.phone,
            contact_preference=payload.contact_preference,
        )
        db.add(customer)
        db.flush()
    else:
        customer.name = payload.customer_name.strip()
        customer.contact_preference = payload.contact_preference

    vehicle = db.query(Vehicle).filter(Vehicle.registration_number == payload.registration_number).first()
    if not vehicle:
        vehicle = Vehicle(
            customer_id=customer.id,
            registration_number=payload.registration_number,
            model=payload.model.strip(),
        )
        db.add(vehicle)
        db.flush()
    else:
        vehicle.customer_id = customer.id
        vehicle.model = payload.model.strip()

    job = Job(
        job_number=_generate_job_number(db),
        public_token=secrets.token_urlsafe(16),
        customer_id=customer.id,
        vehicle_id=vehicle.id,
        created_by=current_user.id,
        kilometres=payload.kilometres,
        service_type=payload.service_type.strip(),
        complaints=payload.complaints.strip(),
        estimated_cost=payload.estimated_cost,
        promised_at=payload.promised_at,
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
            note="Job card created",
        )
    )
    db.commit()
    db.refresh(job)
    return serialize_job_detail(job)


@router.get("/{job_id}", response_model=JobDetailOut)
def get_job(
    job_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner", "advisor", "head_mechanic", "mechanic")),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    return serialize_job_detail(job)


@router.patch("/{job_id}/assign", response_model=JobDetailOut)
def assign_job(
    job_id: str,
    payload: JobAssignRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("head_mechanic", "owner")),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    mech = db.get(User, payload.assigned_mechanic_id)
    if not mech or mech.role not in ("mechanic", "head_mechanic") or not mech.is_active:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Active mechanic not found")

    job.assigned_mechanic_id = mech.id
    job.bay_number = payload.bay_number
    if payload.estimated_cost is not None:
        job.estimated_cost = payload.estimated_cost

    db.commit()
    db.refresh(job)
    return serialize_job_detail(job)


@router.patch("/{job_id}/status", response_model=JobDetailOut)
def update_job_status(
    job_id: str,
    payload: JobStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("head_mechanic", "advisor", "owner")),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    if payload.status == "delivered":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Use the billing/delivery endpoint to record payment and mark delivered",
        )
    if job.status == "delivered":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Delivered job cannot be changed")

    old_status = job.status
    job.status = payload.status
    if payload.status == "ready" and job.ready_at is None:
        job.ready_at = datetime.now(timezone.utc)

    if payload.waiting_for_part is not None:
        job.waiting_for_part = payload.waiting_for_part
        if payload.waiting_for_part and payload.waiting_part_reason:
            job.waiting_part_reason = payload.waiting_part_reason.strip()
        elif not payload.waiting_for_part:
            job.waiting_part_reason = None

    if old_status != payload.status or payload.note:
        db.add(
            StatusHistory(
                job_id=job.id,
                old_status=old_status,
                new_status=payload.status,
                changed_by=current_user.id,
                note=payload.note,
            )
        )

    db.commit()
    db.refresh(job)
    return serialize_job_detail(job)


@router.post("/{job_id}/contact-attempts", response_model=ContactAttemptOut, status_code=status.HTTP_201_CREATED)
def log_contact_attempt(
    job_id: str,
    payload: ContactAttemptCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("advisor", "owner")),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    attempt = ContactAttempt(
        job_id=job.id,
        attempted_by=current_user.id,
        outcome=payload.outcome,
        note=payload.note,
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return ContactAttemptOut(
        id=attempt.id,
        outcome=attempt.outcome,
        note=attempt.note,
        attempted_at=attempt.attempted_at,
        attempted_by_name=current_user.name,
    )


@router.patch("/{job_id}/dispute", response_model=JobDetailOut)
def update_dispute(
    job_id: str,
    payload: DisputeUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("advisor", "owner")),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    job.is_disputed = payload.is_disputed
    job.dispute_note = payload.dispute_note.strip() if payload.dispute_note else None
    db.commit()
    db.refresh(job)
    return serialize_job_detail(job)
