from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..auth import require_roles
from ..database import get_db
from ..models import User, Vehicle
from ..schemas import CustomerOut, VehicleLookupResponse, VehicleOut

router = APIRouter(prefix="/api/vehicles", tags=["Vehicles"])


@router.get("/lookup", response_model=VehicleLookupResponse)
def lookup_vehicle(
    reg: str = Query(..., min_length=2),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner", "advisor")),
):
    normalized = reg.strip().upper().replace(" ", "")
    vehicle = db.query(Vehicle).filter(Vehicle.registration_number == normalized).first()
    if not vehicle:
        return VehicleLookupResponse(found=False)

    return VehicleLookupResponse(
        found=True,
        vehicle=VehicleOut.model_validate(vehicle),
        customer=CustomerOut.model_validate(vehicle.customer),
    )
