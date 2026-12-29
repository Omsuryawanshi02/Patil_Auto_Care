from datetime import datetime, timedelta, timezone
from urllib.parse import quote

from .models import Job
from .schemas import (
    ContactAttemptOut,
    ExtraWorkOut,
    JobDetailOut,
    JobPartOut,
    JobSummaryOut,
    PaymentOut,
    StatusHistoryOut,
)


def compute_is_late(job: Job, now: datetime | None = None) -> bool:
    """A job is late if ready > 15 minutes after promised_at, or currently open and > 15 min past promised_at."""
    now = now or datetime.now(timezone.utc)
    promised = job.promised_at
    if promised.tzinfo is None:
        promised = promised.replace(tzinfo=timezone.utc)

    cutoff = promised + timedelta(minutes=15)
    if job.ready_at is not None:
        ready = job.ready_at if job.ready_at.tzinfo else job.ready_at.replace(tzinfo=timezone.utc)
        return ready > cutoff
    if job.status in ("received", "in_progress"):
        return now > cutoff
    return False


def build_whatsapp_url(job: Job) -> str | None:
    if job.customer.contact_preference != "whatsapp":
        return None
    phone = job.customer.phone
    if len(phone) == 10:
        phone = f"91{phone}"
    text = (
        f"Hello {job.customer.name}, your {job.vehicle.model} ({job.vehicle.registration_number}) "
        f"at Patil Auto Care (Job {job.job_number}) is READY for pickup. "
        f"Estimated amount: Rs.{job.estimated_cost}."
    )
    return f"https://wa.me/{phone}?text={quote(text)}"


def serialize_extra_work(ew) -> ExtraWorkOut:
    return ExtraWorkOut(
        id=ew.id,
        job_id=ew.job_id,
        description=ew.description,
        estimated_price=ew.estimated_price,
        approval_status=ew.approval_status,
        approval_method=ew.approval_method,
        recorded_by=ew.recorded_by,
        recorded_by_name=ew.recorder.name if ew.recorder else None,
        decided_at=ew.decided_at,
        work_started=ew.work_started,
        created_at=ew.created_at,
    )


def serialize_job_summary(job: Job) -> JobSummaryOut:
    return JobSummaryOut(
        id=job.id,
        job_number=job.job_number,
        public_token=job.public_token,
        customer_name=job.customer.name,
        phone=job.customer.phone,
        contact_preference=job.customer.contact_preference,
        registration_number=job.vehicle.registration_number,
        model=job.vehicle.model,
        kilometres=job.kilometres,
        service_type=job.service_type,
        estimated_cost=job.estimated_cost,
        final_amount=job.final_amount,
        promised_at=job.promised_at,
        status=job.status,
        waiting_for_approval=job.waiting_for_approval,
        waiting_for_part=job.waiting_for_part,
        waiting_part_reason=job.waiting_part_reason,
        bay_number=job.bay_number,
        assigned_mechanic_id=job.assigned_mechanic_id,
        assigned_mechanic_name=job.assigned_mechanic.name if job.assigned_mechanic else None,
        is_late=compute_is_late(job),
        is_disputed=job.is_disputed,
        ready_at=job.ready_at,
        delivered_at=job.delivered_at,
        created_at=job.created_at,
    )


def serialize_job_detail(job: Job) -> JobDetailOut:
    summary = serialize_job_summary(job)
    return JobDetailOut(
        **summary.model_dump(),
        complaints=job.complaints,
        dispute_note=job.dispute_note,
        whatsapp_ready_url=build_whatsapp_url(job),
        extra_work=[serialize_extra_work(ew) for ew in sorted(job.extra_work, key=lambda x: x.created_at)],
        job_parts=[
            JobPartOut(
                id=jp.id,
                part_id=jp.part_id,
                part_name=jp.part.name,
                quantity_used=jp.quantity_used,
                out_of_stock_event=jp.out_of_stock_event,
                note=jp.note,
                created_at=jp.created_at,
            )
            for jp in sorted(job.job_parts, key=lambda x: x.created_at)
        ],
        payments=[
            PaymentOut(
                id=p.id,
                amount=p.amount,
                mode=p.mode,
                is_settlement=p.is_settlement,
                paid_at=p.paid_at,
            )
            for p in sorted(job.payments, key=lambda x: x.paid_at)
        ],
        contact_attempts=[
            ContactAttemptOut(
                id=ca.id,
                outcome=ca.outcome,
                note=ca.note,
                attempted_at=ca.attempted_at,
                attempted_by_name=ca.user.name if ca.user else None,
            )
            for ca in sorted(job.contact_attempts, key=lambda x: x.attempted_at, reverse=True)
        ],
        status_history=[
            StatusHistoryOut(
                id=sh.id,
                old_status=sh.old_status,
                new_status=sh.new_status,
                changed_by_name=sh.user.name if sh.user else None,
                note=sh.note,
                changed_at=sh.changed_at,
            )
            for sh in sorted(job.status_history, key=lambda x: x.changed_at)
        ],
    )
