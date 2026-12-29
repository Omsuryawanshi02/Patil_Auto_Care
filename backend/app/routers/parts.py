from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from ..auth import require_roles
from ..database import get_db
from ..models import Job, JobPart, Part, User
from ..schemas import JobPartCreate, JobPartOut, PartCreate, PartOut, PartUpdate

router = APIRouter(prefix="/api", tags=["Parts & Inventory"])


def _serialize_part(p: Part) -> PartOut:
    return PartOut(
        id=p.id,
        name=p.name,
        sku=p.sku,
        quantity=p.quantity,
        low_stock_threshold=p.low_stock_threshold,
        unit_price=p.unit_price,
        is_low_stock=p.quantity <= p.low_stock_threshold,
    )


@router.get("/parts", response_model=list[PartOut])
def list_parts(
    low_stock: bool = Query(default=False),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner", "head_mechanic")),
):
    parts = db.query(Part).order_by(Part.name.asc()).all()
    out = [_serialize_part(p) for p in parts]
    if low_stock:
        out = [p for p in out if p.is_low_stock]
    return out


@router.post("/parts", response_model=PartOut, status_code=status.HTTP_201_CREATED)
def create_part(
    payload: PartCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner")),
):
    sku = payload.sku.strip().upper()
    if db.query(Part).filter(Part.sku == sku).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Part SKU already exists")
    if db.query(Part).filter(Part.name == payload.name.strip()).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Part name already exists")

    part = Part(
        name=payload.name.strip(),
        sku=sku,
        quantity=payload.quantity,
        low_stock_threshold=payload.low_stock_threshold,
        unit_price=payload.unit_price,
    )
    db.add(part)
    db.commit()
    db.refresh(part)
    return _serialize_part(part)


@router.patch("/parts/{part_id}", response_model=PartOut)
def update_part(
    part_id: str,
    payload: PartUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner")),
):
    part = db.get(Part, part_id)
    if not part:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Part not found")

    if payload.quantity is not None:
        part.quantity = payload.quantity
    if payload.low_stock_threshold is not None:
        part.low_stock_threshold = payload.low_stock_threshold
    if payload.unit_price is not None:
        part.unit_price = payload.unit_price

    db.commit()
    db.refresh(part)
    return _serialize_part(part)


@router.post("/jobs/{job_id}/parts", response_model=JobPartOut, status_code=status.HTTP_201_CREATED)
def add_job_part(
    job_id: str,
    payload: JobPartCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("head_mechanic", "owner")),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    part = db.get(Part, payload.part_id)
    if not part:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Part not found")

    out_of_stock = part.quantity < payload.quantity_used
    if not out_of_stock:
        part.quantity -= payload.quantity_used
    else:
        job.waiting_for_part = True
        job.waiting_part_reason = f"{part.name} out of stock (needed {payload.quantity_used}, available {part.quantity})"

    jp = JobPart(
        job_id=job.id,
        part_id=part.id,
        quantity_used=payload.quantity_used,
        out_of_stock_event=out_of_stock,
        note=payload.note,
    )
    db.add(jp)
    db.commit()
    db.refresh(jp)
    return JobPartOut(
        id=jp.id,
        part_id=jp.part_id,
        part_name=part.name,
        quantity_used=jp.quantity_used,
        out_of_stock_event=jp.out_of_stock_event,
        note=jp.note,
        created_at=jp.created_at,
    )
