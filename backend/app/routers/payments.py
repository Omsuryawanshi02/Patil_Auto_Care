from datetime import datetime, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..auth import require_roles
from ..database import get_db
from ..helpers import serialize_job_detail
from ..models import Job, LedgerEntry, LoyaltyTransaction, Payment, StatusHistory, User
from ..schemas import DeliverRequest, JobDetailOut, PaymentOut, UdhaarSettleRequest

router = APIRouter(prefix="/api", tags=["Payments & Udhaar"])


@router.post("/jobs/{job_id}/deliver", response_model=JobDetailOut)
def deliver_job(
    job_id: str,
    payload: DeliverRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("advisor", "owner")),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    if job.status == "delivered":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Job is already delivered")

    total_paid = sum((p.amount for p in payload.payments), Decimal("0"))
    if total_paid != payload.final_amount:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Payment amounts must equal final amount",
        )

    if payload.redeem_points > 0:
        balance = sum(
            t.points for t in db.query(LoyaltyTransaction).filter(LoyaltyTransaction.customer_id == job.customer_id).all()
        )
        if payload.redeem_points > balance:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Insufficient loyalty points for redemption",
            )
        db.add(
            LoyaltyTransaction(
                customer_id=job.customer_id,
                job_id=job.id,
                points=-payload.redeem_points,
                txn_type="redeem",
                note=f"Redeemed {payload.redeem_points} pts on {job.job_number}",
            )
        )

    now = datetime.now(timezone.utc)
    old_status = job.status
    if job.ready_at is None:
        job.ready_at = now
    job.final_amount = payload.final_amount
    job.status = "delivered"
    job.delivered_at = now
    job.waiting_for_approval = False
    job.waiting_for_part = False

    collected_cash_upi = Decimal("0")
    for p in payload.payments:
        db.add(
            Payment(
                job_id=job.id,
                amount=p.amount,
                mode=p.mode,
                is_settlement=False,
                recorded_by=current_user.id,
                paid_at=now,
            )
        )
        if p.mode in ("upi", "cash"):
            collected_cash_upi += p.amount
            db.add(
                LedgerEntry(
                    entry_type="income",
                    category="service_revenue",
                    amount=p.amount,
                    mode=p.mode,
                    reference_id=job.id,
                    description=f"Service payment for {job.job_number} ({job.vehicle.registration_number})",
                    entry_date=now,
                    recorded_by=current_user.id,
                )
            )

    earned_pts = int(collected_cash_upi // Decimal("100"))
    if earned_pts > 0:
        db.add(
            LoyaltyTransaction(
                customer_id=job.customer_id,
                job_id=job.id,
                points=earned_pts,
                txn_type="earn",
                note=f"Earned on {job.job_number} (Rs.{collected_cash_upi})",
            )
        )

    db.add(
        StatusHistory(
            job_id=job.id,
            old_status=old_status,
            new_status="delivered",
            changed_by=current_user.id,
            note=f"Delivered, final amount Rs.{payload.final_amount}",
        )
    )
    db.commit()
    db.refresh(job)
    return serialize_job_detail(job)


@router.get("/payments/udhaar")
def list_pending_udhaar(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner", "advisor")),
):
    now = datetime.now(timezone.utc)
    udhaar_jobs = (
        db.query(Job)
        .join(Payment)
        .filter(Payment.mode == "udhaar")
        .distinct()
        .all()
    )

    by_customer: dict[str, dict] = {}
    for job in udhaar_jobs:
        udhaar_total = sum((p.amount for p in job.payments if p.mode == "udhaar"), Decimal("0"))
        settled_total = sum((p.amount for p in job.payments if p.is_settlement), Decimal("0"))
        balance = udhaar_total - settled_total
        if balance <= 0:
            continue

        created = job.delivered_at or job.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        age_days = max(0, (now - created).days)

        cust = job.customer
        if cust.id not in by_customer:
            by_customer[cust.id] = {
                "customer_id": cust.id,
                "customer_name": cust.name,
                "phone": cust.phone,
                "total_udhaar": Decimal("0"),
                "total_settled": Decimal("0"),
                "balance_due": Decimal("0"),
                "oldest_unpaid_days": 0,
                "jobs": [],
            }

        entry = by_customer[cust.id]
        entry["total_udhaar"] += udhaar_total
        entry["total_settled"] += settled_total
        entry["balance_due"] += balance
        entry["oldest_unpaid_days"] = max(entry["oldest_unpaid_days"], age_days)
        entry["jobs"].append(
            {
                "job_id": job.id,
                "job_number": job.job_number,
                "registration_number": job.vehicle.registration_number,
                "udhaar_amount": float(udhaar_total),
                "settled_amount": float(settled_total),
                "balance_due": float(balance),
                "age_days": age_days,
            }
        )

    result = list(by_customer.values())
    for r in result:
        r["total_udhaar"] = float(r["total_udhaar"])
        r["total_settled"] = float(r["total_settled"])
        r["balance_due"] = float(r["balance_due"])
    return sorted(result, key=lambda x: x["oldest_unpaid_days"], reverse=True)


@router.post("/payments/udhaar/{job_id}/settle", response_model=PaymentOut, status_code=status.HTTP_201_CREATED)
def settle_udhaar(
    job_id: str,
    payload: UdhaarSettleRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("advisor", "owner")),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    udhaar_total = sum((p.amount for p in job.payments if p.mode == "udhaar"), Decimal("0"))
    settled_total = sum((p.amount for p in job.payments if p.is_settlement), Decimal("0"))
    remaining = udhaar_total - settled_total

    if remaining <= 0:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="No pending udhaar balance on this job")
    if payload.amount > remaining:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Settlement amount exceeds pending udhaar balance",
        )

    payment = Payment(
        job_id=job.id,
        amount=payload.amount,
        mode=payload.mode,
        is_settlement=True,
        recorded_by=current_user.id,
    )
    db.add(payment)
    db.add(
        LedgerEntry(
            entry_type="income",
            category="service_revenue",
            amount=payload.amount,
            mode=payload.mode,
            reference_id=job.id,
            description=f"Udhaar settlement for {job.job_number}",
            recorded_by=current_user.id,
        )
    )
    earned_pts = int(payload.amount // Decimal("100"))
    if earned_pts > 0:
        db.add(
            LoyaltyTransaction(
                customer_id=job.customer_id,
                job_id=job.id,
                points=earned_pts,
                txn_type="earn",
                note=f"Earned on udhaar settlement for {job.job_number}",
            )
        )
    db.commit()
    db.refresh(payment)
    return PaymentOut(
        id=payment.id,
        amount=payment.amount,
        mode=payment.mode,
        is_settlement=payment.is_settlement,
        paid_at=payment.paid_at,
    )
