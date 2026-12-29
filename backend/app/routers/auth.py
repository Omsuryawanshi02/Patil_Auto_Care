from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..auth import (
    authenticate_with_supabase,
    create_access_token,
    hash_password,
    require_roles,
    signup_with_supabase,
    verify_password,
)
from ..config import get_settings
from ..database import get_db
from ..models import Customer, User
from ..schemas import LoginRequest, LoginResponse, RegisterRequest, StaffCreate, StaffUpdate, UserOut

router = APIRouter(prefix="/api", tags=["Auth & Staff"])


@router.post("/auth/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    uname = payload.username.strip().lower()
    user = db.query(User).filter(User.username == uname).first()

    # If Supabase Auth is configured and username is an email, try Supabase Auth first
    settings = get_settings()
    if settings.supabase_enabled and "@" in uname:
        sb_res = authenticate_with_supabase(uname, payload.password)
        if sb_res and sb_res.get("user"):
            sb_uid = sb_res["user"].get("id")
            if not user and sb_uid:
                user = db.query(User).filter(User.supabase_uid == sb_uid).first()
            if user and user.is_active:
                return LoginResponse(
                    access_token=sb_res["access_token"],
                    user=UserOut.model_validate(user),
                )

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User account is inactive")

    token = create_access_token(user)
    return LoginResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/auth/register", response_model=LoginResponse, status_code=status.HTTP_201_CREATED)
def register_customer(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    if db.query(User).filter(User.username == email).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists")

    sb_uid = None
    sb_access_token = None
    settings = get_settings()
    if settings.supabase_enabled:
        sb_res = signup_with_supabase(email, payload.password, payload.name.strip())
        if sb_res:
            sb_user = sb_res.get("user") or sb_res
            sb_uid = sb_user.get("id")
            sb_access_token = sb_res.get("access_token")

    user = User(
        supabase_uid=sb_uid,
        name=payload.name.strip(),
        username=email,
        password_hash=hash_password(payload.password),
        role="customer",
        is_active=True,
    )
    db.add(user)

    customer = db.query(Customer).filter(Customer.phone == payload.phone).first()
    if not customer:
        db.add(Customer(name=payload.name.strip(), phone=payload.phone, contact_preference="whatsapp"))

    db.commit()
    db.refresh(user)

    token = sb_access_token or create_access_token(user)
    return LoginResponse(access_token=token, user=UserOut.model_validate(user))


@router.get("/staff", response_model=list[UserOut])
def list_staff(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "head_mechanic")),
):
    query = db.query(User)
    if current_user.role == "head_mechanic":
        query = query.filter(User.role.in_(["mechanic", "head_mechanic"]), User.is_active.is_(True))
    return query.order_by(User.name.asc()).all()


@router.post("/staff", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_staff(
    payload: StaffCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner")),
):
    username = payload.username.strip().lower()
    if db.query(User).filter(User.username == username).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Username already exists")

    user = User(
        name=payload.name.strip(),
        username=username,
        password_hash=hash_password(payload.password),
        role=payload.role,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.patch("/staff/{user_id}", response_model=UserOut)
def update_staff(
    user_id: str,
    payload: StaffUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles("owner")),
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff member not found")

    if payload.is_active is not None:
        user.is_active = payload.is_active
    if payload.role is not None:
        user.role = payload.role

    db.commit()
    db.refresh(user)
    return user
