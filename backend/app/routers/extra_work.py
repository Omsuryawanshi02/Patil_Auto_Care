from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..auth import require_roles
from ..database import get_db
from ..helpers import serialize_extra_work
from ..models import ExtraWork, Job, User
from ..schemas import ExtraWorkCreate, ExtraWorkDecision, ExtraWorkOut

router = APIRouter(prefix="/api", tags=["Extra Work"])


@router.post("/jobs/{job_id}/extra-work", response_model=ExtraWorkOut, status_code=status.HTTP_201_CREATED)
def add_extra_work(
    job_id: str,
    payload: ExtraWorkCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("head_mechanic", "owner")),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    if job.status == "delivered":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Cannot add extra work to a delivered job")

    ew = ExtraWork(
        job_id=job.id,
        description=payload.description.strip(),
        estimated_price=payload.estimated_price,
        approval_status="pending",
    )
    job.waiting_for_approval = True
    db.add(ew)
    db.commit()
    db.refresh(ew)
    return serialize_extra_work(ew)


@router.post("/extra-work/{extra_work_id}/decision", response_model=ExtraWorkOut)
def record_extra_work_decision(
    extra_work_id: str,
    payload: ExtraWorkDecision,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("advisor", "owner")),
):
    ew = db.get(ExtraWork, extra_work_id)
    if not ew:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Extra work item not found")
    if ew.approval_status != "pending":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Decision already recorded")

    ew.approval_status = payload.decision
    ew.approval_method = payload.method
    ew.recorded_by = current_user.id
    ew.decided_at = datetime.now(timezone.utc)

    db.flush()
    pending_count = (
        db.query(ExtraWork)
        .filter(ExtraWork.job_id == ew.job_id, ExtraWork.approval_status == "pending")
        .count()
    )
    ew.job.waiting_for_approval = pending_count > 0

    db.commit()
    db.refresh(ew)
    return serialize_extra_work(ew)


@router.patch("/extra-work/{extra_work_id}/start", response_model=ExtraWorkOut)
def start_extra_work(
    extra_work_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("head_mechanic", "owner")),
):
    ew = db.get(ExtraWork, extra_work_id)
    if not ew:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Extra work item not found")
    if ew.approval_status != "approved":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Extra work cannot start without customer approval",
        )

    ew.work_started = True
    db.commit()
    db.refresh(ew)
    return serialize_extra_work(ew)
