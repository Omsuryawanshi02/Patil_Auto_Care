from datetime import datetime
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, Field, field_validator


# --- Auth & Staff ---
class LoginRequest(BaseModel):
    username: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=3, max_length=128)


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=120)
    phone: str = Field(min_length=10, max_length=15)
    password: str = Field(min_length=6, max_length=128)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        digits = "".join(ch for ch in v if ch.isdigit())
        if len(digits) != 10:
            raise ValueError("Phone number must be 10 digits")
        return digits


class UserOut(BaseModel):
    id: str
    name: str
    username: str
    role: str
    is_active: bool

    model_config = {"from_attributes": True}


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class StaffCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    username: str = Field(min_length=2, max_length=60)
    password: str = Field(min_length=4, max_length=128)
    role: Literal["owner", "advisor", "head_mechanic", "mechanic"]


class StaffUpdate(BaseModel):
    is_active: bool | None = None
    role: Literal["owner", "advisor", "head_mechanic", "mechanic"] | None = None


# --- Vehicles & Lookup ---
class CustomerOut(BaseModel):
    id: str
    name: str
    phone: str
    contact_preference: str

    model_config = {"from_attributes": True}


class VehicleOut(BaseModel):
    id: str
    registration_number: str
    model: str

    model_config = {"from_attributes": True}


class VehicleLookupResponse(BaseModel):
    found: bool
    vehicle: VehicleOut | None = None
    customer: CustomerOut | None = None


# --- Jobs ---
class JobCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=10, max_length=15)
    contact_preference: Literal["whatsapp", "calls_only"] = "whatsapp"
    registration_number: str = Field(min_length=4, max_length=20)
    model: str = Field(min_length=2, max_length=100)
    kilometres: int = Field(ge=0)
    service_type: str = Field(min_length=2, max_length=80)
    complaints: str = Field(min_length=2)
    estimated_cost: Decimal = Field(ge=0)
    promised_at: datetime

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        digits = "".join(ch for ch in v if ch.isdigit())
        if len(digits) != 10:
            raise ValueError("Phone number must be 10 digits")
        return digits

    @field_validator("registration_number")
    @classmethod
    def normalize_reg(cls, v: str) -> str:
        return v.strip().upper().replace(" ", "")


class JobAssignRequest(BaseModel):
    assigned_mechanic_id: str
    bay_number: int = Field(ge=1, le=4)
    estimated_cost: Decimal | None = Field(default=None, ge=0)


class JobStatusUpdate(BaseModel):
    status: Literal["received", "in_progress", "ready", "delivered"]
    waiting_for_part: bool | None = None
    waiting_part_reason: str | None = None
    note: str | None = None


class ContactAttemptCreate(BaseModel):
    outcome: Literal["no_answer", "busy", "switched_off", "reached"]
    note: str | None = None


class ContactAttemptOut(BaseModel):
    id: str
    outcome: str
    note: str | None
    attempted_at: datetime
    attempted_by_name: str | None = None


class DisputeUpdate(BaseModel):
    is_disputed: bool
    dispute_note: str | None = None


# --- Extra Work ---
class ExtraWorkCreate(BaseModel):
    description: str = Field(min_length=2)
    estimated_price: Decimal = Field(gt=0)


class ExtraWorkDecision(BaseModel):
    decision: Literal["approved", "rejected"]
    method: Literal["phone", "customer_link"] = "phone"


class PublicExtraWorkDecision(BaseModel):
    decision: Literal["approved", "rejected"]


class ExtraWorkOut(BaseModel):
    id: str
    job_id: str
    description: str
    estimated_price: Decimal
    approval_status: str
    approval_method: str | None
    recorded_by: str | None
    recorded_by_name: str | None = None
    decided_at: datetime | None
    work_started: bool
    created_at: datetime


# --- Parts ---
class PartCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    sku: str = Field(min_length=2, max_length=60)
    quantity: int = Field(ge=0)
    low_stock_threshold: int = Field(ge=0, default=5)
    unit_price: Decimal = Field(ge=0)


class PartUpdate(BaseModel):
    quantity: int | None = Field(default=None, ge=0)
    low_stock_threshold: int | None = Field(default=None, ge=0)
    unit_price: Decimal | None = Field(default=None, ge=0)


class PartOut(BaseModel):
    id: str
    name: str
    sku: str
    quantity: int
    low_stock_threshold: int
    unit_price: Decimal
    is_low_stock: bool


class JobPartCreate(BaseModel):
    part_id: str
    quantity_used: int = Field(gt=0)
    note: str | None = None


class JobPartOut(BaseModel):
    id: str
    part_id: str
    part_name: str
    quantity_used: int
    out_of_stock_event: bool
    note: str | None
    created_at: datetime


# --- Payments & Delivery ---
class PaymentItem(BaseModel):
    mode: Literal["upi", "cash", "udhaar"]
    amount: Decimal = Field(gt=0)


class DeliverRequest(BaseModel):
    final_amount: Decimal = Field(ge=0)
    redeem_points: int = Field(default=0, ge=0)
    payments: list[PaymentItem] = Field(min_length=1)


class PaymentOut(BaseModel):
    id: str
    amount: Decimal
    mode: str
    is_settlement: bool
    paid_at: datetime


class UdhaarSettleRequest(BaseModel):
    mode: Literal["upi", "cash"]
    amount: Decimal = Field(gt=0)


class StatusHistoryOut(BaseModel):
    id: str
    old_status: str | None
    new_status: str
    changed_by_name: str | None = None
    note: str | None
    changed_at: datetime


class JobSummaryOut(BaseModel):
    id: str
    job_number: str
    public_token: str
    customer_name: str
    phone: str
    contact_preference: str
    registration_number: str
    model: str
    kilometres: int
    service_type: str
    estimated_cost: Decimal
    final_amount: Decimal | None
    promised_at: datetime
    status: str
    waiting_for_approval: bool
    waiting_for_part: bool
    waiting_part_reason: str | None
    bay_number: int | None
    assigned_mechanic_id: str | None
    assigned_mechanic_name: str | None
    is_late: bool
    is_disputed: bool
    ready_at: datetime | None
    delivered_at: datetime | None
    created_at: datetime


class JobDetailOut(JobSummaryOut):
    complaints: str
    dispute_note: str | None
    whatsapp_ready_url: str | None
    extra_work: list[ExtraWorkOut]
    job_parts: list[JobPartOut]
    payments: list[PaymentOut]
    contact_attempts: list[ContactAttemptOut]
    status_history: list[StatusHistoryOut]


class PublicJobOut(BaseModel):
    job_number: str
    vehicle_model: str
    registration_number: str
    status: str
    waiting_for_approval: bool
    waiting_for_part: bool
    waiting_part_reason: str | None
    estimated_cost: Decimal
    final_amount: Decimal | None
    promised_at: datetime
    loyalty_points: int = 0
    extra_work: list[ExtraWorkOut]


# --- Phase 2: Online Booking ---
class BookingCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=10, max_length=15)
    contact_preference: Literal["whatsapp", "calls_only"] = "whatsapp"
    registration_number: str = Field(min_length=4, max_length=20)
    model: str = Field(min_length=2, max_length=100)
    service_type: str = Field(min_length=2, max_length=80)
    complaints: str = Field(min_length=2)
    slot_at: datetime

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        digits = "".join(ch for ch in v if ch.isdigit())
        if len(digits) != 10:
            raise ValueError("Phone number must be 10 digits")
        return digits

    @field_validator("registration_number")
    @classmethod
    def normalize_reg(cls, v: str) -> str:
        return v.strip().upper().replace(" ", "")


class BookingOut(BaseModel):
    id: str
    booking_code: str
    customer_name: str
    phone: str
    contact_preference: str
    registration_number: str
    model: str
    service_type: str
    complaints: str
    slot_at: datetime
    status: str
    job_id: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class BookingStatusUpdate(BaseModel):
    status: Literal["pending", "confirmed", "cancelled"]


class BookingConvertRequest(BaseModel):
    kilometres: int = Field(default=0, ge=0)
    estimated_cost: Decimal = Field(default=Decimal("500.00"), ge=0)


# --- Phase 2: Loyalty ---
class LoyaltyTxnOut(BaseModel):
    id: str
    points: int
    txn_type: str
    note: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class LoyaltySummaryOut(BaseModel):
    customer_id: str
    customer_name: str
    phone: str
    points_balance: int
    transactions: list[LoyaltyTxnOut]


# --- Phase 2: AI Chatbot ---
class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    public_token: str | None = None


class ChatResponse(BaseModel):
    reply: str
    source: str


# --- Phase 2: Full Accounting ---
class LedgerEntryCreate(BaseModel):
    entry_type: Literal["income", "expense"]
    category: str = Field(min_length=2, max_length=40)
    amount: Decimal = Field(gt=0)
    mode: Literal["upi", "cash", "bank"]
    description: str = Field(min_length=2)
    entry_date: datetime | None = None


class LedgerEntryOut(BaseModel):
    id: str
    entry_type: str
    category: str
    amount: Decimal
    mode: str
    reference_id: str | None
    description: str
    entry_date: datetime
    created_at: datetime

    model_config = {"from_attributes": True}


class InvoiceOut(BaseModel):
    id: str
    job_id: str
    invoice_number: str
    subtotal: Decimal
    discount_amount: Decimal
    gst_rate: Decimal
    gst_amount: Decimal
    total_amount: Decimal
    issued_at: datetime

    model_config = {"from_attributes": True}
