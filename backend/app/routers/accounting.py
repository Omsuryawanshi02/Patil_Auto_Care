import csv
import io
from datetime import datetime, timezone
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from ..auth import require_roles
from ..database import get_db
from ..models import Invoice, Job, LedgerEntry, LoyaltyTransaction, User
from ..schemas import InvoiceOut, LedgerEntryCreate, LedgerEntryOut

router = APIRouter(prefix="/api/accounting", tags=["Full Accounting"])


@router.get("/summary")
def accounting_summary(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner")),
):
    entries = db.query(LedgerEntry).all()
    total_income = sum((e.amount for e in entries if e.entry_type == "income"), Decimal("0"))
    total_expense = sum((e.amount for e in entries if e.entry_type == "expense"), Decimal("0"))
    net_profit = total_income - total_expense

    invoices = db.query(Invoice).all()
    total_gst = sum((inv.gst_amount for inv in invoices), Decimal("0"))

    return {
        "total_income": float(total_income),
        "total_expense": float(total_expense),
        "net_profit": float(net_profit),
        "total_gst_collected": float(total_gst),
        "invoices_count": len(invoices),
        "entries_count": len(entries),
    }


@router.get("/ledger", response_model=list[LedgerEntryOut])
def list_ledger(
    entry_type: str | None = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner")),
):
    query = db.query(LedgerEntry)
    if entry_type in ("income", "expense"):
        query = query.filter(LedgerEntry.entry_type == entry_type)
    return query.order_by(LedgerEntry.entry_date.desc()).all()


@router.post("/ledger", response_model=LedgerEntryOut, status_code=status.HTTP_201_CREATED)
def add_ledger_entry(
    payload: LedgerEntryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("owner")),
):
    entry = LedgerEntry(
        entry_type=payload.entry_type,
        category=payload.category.strip(),
        amount=payload.amount,
        mode=payload.mode,
        description=payload.description.strip(),
        entry_date=payload.entry_date or datetime.now(timezone.utc),
        recorded_by=current_user.id,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.get("/ledger/csv")
def export_ledger_csv(
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner")),
):
    entries = db.query(LedgerEntry).order_by(LedgerEntry.entry_date.desc()).all()
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerow(["Date", "Type", "Category", "Mode", "Amount (Rs)", "Description"])
    for e in entries:
        writer.writerow([e.entry_date.isoformat(), e.entry_type, e.category, e.mode, str(e.amount), e.description])
    out.seek(0)
    return StreamingResponse(
        iter([out.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="patil-auto-care-ledger.csv"'},
    )


@router.post("/invoices/{job_id}", response_model=InvoiceOut, status_code=status.HTTP_201_CREATED)
def generate_invoice(
    job_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("advisor", "owner")),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    existing = db.query(Invoice).filter(Invoice.job_id == job.id).first()
    if existing:
        return existing

    total = job.final_amount if job.final_amount is not None else job.estimated_cost
    redeemed = sum(
        abs(t.points)
        for t in db.query(LoyaltyTransaction).filter(
            LoyaltyTransaction.job_id == job.id,
            LoyaltyTransaction.txn_type == "redeem",
        ).all()
    )
    discount = Decimal(str(redeemed))
    gst_rate = Decimal("18.00")
    subtotal = (total / (Decimal("1") + gst_rate / Decimal("100"))).quantize(Decimal("0.01"))
    gst_amount = (total - subtotal).quantize(Decimal("0.01"))

    count = db.query(Invoice).count()
    inv_num = f"INV-{datetime.now(timezone.utc).strftime('%Y%m')}-{count + 1:04d}"

    inv = Invoice(
        job_id=job.id,
        invoice_number=inv_num,
        subtotal=subtotal,
        discount_amount=discount,
        gst_rate=gst_rate,
        gst_amount=gst_amount,
        total_amount=total,
    )
    db.add(inv)
    db.commit()
    db.refresh(inv)
    return inv
