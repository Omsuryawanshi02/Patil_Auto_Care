from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..auth import require_roles
from ..database import get_db
from ..helpers import serialize_extra_work, serialize_job_summary
from ..models import Booking, Customer, ExtraWork, Job, LoyaltyTransaction, User
from ..schemas import ExtraWorkOut, PublicExtraWorkDecision, PublicJobOut

router = APIRouter(prefix="/api/public", tags=["Customer Public Link"])


@router.get("/jobs/{public_token}", response_model=PublicJobOut)
def get_public_job(public_token: str, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.public_token == public_token).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    points_balance = sum(
        t.points for t in db.query(LoyaltyTransaction).filter(LoyaltyTransaction.customer_id == job.customer_id).all()
    )

    return PublicJobOut(
        job_number=job.job_number,
        vehicle_model=job.vehicle.model,
        registration_number=job.vehicle.registration_number,
        status=job.status,
        waiting_for_approval=job.waiting_for_approval,
        waiting_for_part=job.waiting_for_part,
        waiting_part_reason=job.waiting_part_reason,
        estimated_cost=job.estimated_cost,
        final_amount=job.final_amount,
        promised_at=job.promised_at,
        loyalty_points=points_balance,
        extra_work=[serialize_extra_work(ew) for ew in sorted(job.extra_work, key=lambda x: x.created_at)],
    )


@router.post("/jobs/{public_token}/extra-work/{extra_work_id}/decision", response_model=ExtraWorkOut)
def public_extra_work_decision(
    public_token: str,
    extra_work_id: str,
    payload: PublicExtraWorkDecision,
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.public_token == public_token).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    ew = db.query(ExtraWork).filter(ExtraWork.id == extra_work_id, ExtraWork.job_id == job.id).first()
    if not ew:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Extra work item not found")
    if ew.approval_status != "pending":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Decision already recorded")

    ew.approval_status = payload.decision
    ew.approval_method = "customer_link"
    ew.decided_at = datetime.now(timezone.utc)

    db.flush()
    pending_count = (
        db.query(ExtraWork)
        .filter(ExtraWork.job_id == job.id, ExtraWork.approval_status == "pending")
        .count()
    )
    job.waiting_for_approval = pending_count > 0

    db.commit()
    db.refresh(ew)
    return serialize_extra_work(ew)


@router.get("/customer/portal")
def get_customer_portal(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("customer")),
):
    customer = db.query(Customer).filter(Customer.name == current_user.name).first()
    if not customer:
        return {"loyalty_points": 0, "jobs": [], "bookings": []}

    points = sum(
        t.points for t in db.query(LoyaltyTransaction).filter(LoyaltyTransaction.customer_id == customer.id).all()
    )
    jobs = [
        serialize_job_summary(j)
        for j in db.query(Job).filter(Job.customer_id == customer.id).order_by(Job.created_at.desc()).all()
    ]
    bookings = (
        db.query(Booking)
        .filter(Booking.phone == customer.phone)
        .order_by(Booking.slot_at.desc())
        .all()
    )
    return {
        "customer_name": customer.name,
        "phone": customer.phone,
        "loyalty_points": points,
        "jobs": jobs,
        "bookings": bookings,
    }
