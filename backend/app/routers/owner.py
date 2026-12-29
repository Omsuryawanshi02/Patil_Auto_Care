import csv
import io
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from ..auth import require_roles
from ..database import get_db
from ..helpers import compute_is_late
from ..models import ExtraWork, Job, JobPart, Part, Payment, User

router = APIRouter(prefix="/api/owner", tags=["Owner Dashboard & Reports"])


@router.get("/dashboard")
def owner_dashboard(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner")),
):
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    all_jobs = db.query(Job).all()
    ongoing_today = sum(1 for j in all_jobs if j.status in ("received", "in_progress"))
    late_today = sum(1 for j in all_jobs if compute_is_late(j, now) and (j.created_at.replace(tzinfo=timezone.utc) if j.created_at.tzinfo is None else j.created_at) >= today_start)
    ready_for_pickup = sum(1 for j in all_jobs if j.status == "ready")
    waiting_approval_or_part = sum(1 for j in all_jobs if j.waiting_for_approval or j.waiting_for_part)

    udhaar_total = Decimal("0")
    for j in all_jobs:
        u = sum((p.amount for p in j.payments if p.mode == "udhaar"), Decimal("0"))
        s = sum((p.amount for p in j.payments if p.is_settlement), Decimal("0"))
        if u > s:
            udhaar_total += u - s

    parts = db.query(Part).all()
    low_stock_count = sum(1 for p in parts if p.quantity <= p.low_stock_threshold)

    return {
        "ongoing_today": ongoing_today,
        "late_today": late_today,
        "ready_for_pickup": ready_for_pickup,
        "waiting_approval_or_part": waiting_approval_or_part,
        "pending_udhaar_amount": float(udhaar_total),
        "low_stock_count": low_stock_count,
    }


def _build_monthly_report(db: Session, month: str) -> dict:
    year, mon = map(int, month.split("-"))
    start = datetime(year, mon, 1, tzinfo=timezone.utc)
    end = datetime(year + (1 if mon == 12 else 0), (1 if mon == 12 else mon + 1), 1, tzinfo=timezone.utc)

    jobs = [
        j for j in db.query(Job).all()
        if start <= (j.created_at.replace(tzinfo=timezone.utc) if j.created_at.tzinfo is None else j.created_at) < end
    ]

    completed = [j for j in jobs if j.status == "delivered"]
    late_jobs = []
    for j in jobs:
        if compute_is_late(j):
            promised = j.promised_at.replace(tzinfo=timezone.utc) if j.promised_at.tzinfo is None else j.promised_at
            ref_time = (j.ready_at.replace(tzinfo=timezone.utc) if j.ready_at and j.ready_at.tzinfo is None else j.ready_at) or datetime.now(timezone.utc)
            delay_min = max(0, int((ref_time - promised).total_seconds() // 60))
            reasons = []
            if j.waiting_for_approval or any(ew.approval_status == "pending" for ew in j.extra_work):
                reasons.append("Waiting for approval")
            if j.waiting_for_part or any(jp.out_of_stock_event for jp in j.job_parts):
                reasons.append(j.waiting_part_reason or "Waiting for part")
            late_jobs.append({
                "job_number": j.job_number,
                "registration_number": j.vehicle.registration_number,
                "delay_minutes": delay_min,
                "reason": "; ".join(reasons) if reasons else "Workshop delay",
            })

    upi_total = Decimal("0")
    cash_total = Decimal("0")
    udhaar_outstanding = Decimal("0")

    for j in jobs:
        for p in j.payments:
            if p.mode == "upi":
                upi_total += p.amount
            elif p.mode == "cash":
                cash_total += p.amount
        u = sum((p.amount for p in j.payments if p.mode == "udhaar"), Decimal("0"))
        s = sum((p.amount for p in j.payments if p.is_settlement), Decimal("0"))
        if u > s:
            udhaar_outstanding += u - s

    approvals = sum(1 for j in jobs for ew in j.extra_work if ew.approval_status == "approved")
    rejections = sum(1 for j in jobs for ew in j.extra_work if ew.approval_status == "rejected")
    disputes = sum(1 for j in jobs if j.is_disputed)
    oos_events = sum(1 for j in jobs for jp in j.job_parts if jp.out_of_stock_event)

    return {
        "month": month,
        "jobs_completed": len(completed),
        "late_jobs_count": len(late_jobs),
        "late_jobs": late_jobs,
        "collected_by_mode": {"upi": float(upi_total), "cash": float(cash_total)},
        "udhaar_outstanding": float(udhaar_outstanding),
        "extra_work_approvals": approvals,
        "extra_work_rejections": rejections,
        "disputes_count": disputes,
        "out_of_stock_events": oos_events,
    }


@router.get("/reports/monthly")
def monthly_report(
    month: str = Query(default_factory=lambda: datetime.now(timezone.utc).strftime("%Y-%m"), pattern=r"^\d{4}-\d{2}$"),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner")),
):
    return _build_monthly_report(db, month)


@router.get("/reports/monthly/csv")
def monthly_report_csv(
    month: str = Query(default_factory=lambda: datetime.now(timezone.utc).strftime("%Y-%m"), pattern=r"^\d{4}-\d{2}$"),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner")),
):
    report = _build_monthly_report(db, month)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Metric", "Value"])
    writer.writerow(["Month", report["month"]])
    writer.writerow(["Jobs Completed", report["jobs_completed"]])
    writer.writerow(["Late Jobs (>15m)", report["late_jobs_count"]])
    writer.writerow(["UPI Collected (Rs)", report["collected_by_mode"]["upi"]])
    writer.writerow(["Cash Collected (Rs)", report["collected_by_mode"]["cash"]])
    writer.writerow(["Udhaar Outstanding (Rs)", report["udhaar_outstanding"]])
    writer.writerow(["Extra Work Approvals", report["extra_work_approvals"]])
    writer.writerow(["Extra Work Rejections", report["extra_work_rejections"]])
    writer.writerow(["Disputes", report["disputes_count"]])
    writer.writerow(["Out of Stock Events", report["out_of_stock_events"]])
    writer.writerow([])
    writer.writerow(["Late Job Number", "Registration", "Delay (min)", "Reason"])
    for lj in report["late_jobs"]:
        writer.writerow([lj["job_number"], lj["registration_number"], lj["delay_minutes"], lj["reason"]])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="patil-auto-care-{month}.csv"'},
    )
