from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ..auth import require_roles
from ..database import get_db
from ..models import Customer, LoyaltyTransaction, User
from ..schemas import LoyaltySummaryOut, LoyaltyTxnOut

router = APIRouter(prefix="/api/loyalty", tags=["Loyalty Points"])


@router.get("/customer", response_model=LoyaltySummaryOut)
def get_customer_loyalty(
    phone: str = Query(..., min_length=10),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("advisor", "owner")),
):
    digits = "".join(ch for ch in phone if ch.isdigit())
    customer = db.query(Customer).filter(Customer.phone == digits).first()
    if not customer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")

    txns = (
        db.query(LoyaltyTransaction)
        .filter(LoyaltyTransaction.customer_id == customer.id)
        .order_by(LoyaltyTransaction.created_at.desc())
        .all()
    )
    balance = sum(t.points for t in txns)
    return LoyaltySummaryOut(
        customer_id=customer.id,
        customer_name=customer.name,
        phone=customer.phone,
        points_balance=balance,
        transactions=[LoyaltyTxnOut.model_validate(t) for t in txns],
    )
