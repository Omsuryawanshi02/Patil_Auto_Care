import uuid
from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('owner', 'advisor', 'head_mechanic', 'mechanic', 'customer')", name="ck_users_role"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    supabase_uid: Mapped[str | None] = mapped_column(String(36), unique=True, nullable=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    username: Mapped[str] = mapped_column(String(60), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(30), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class Customer(Base):
    __tablename__ = "customers"
    __table_args__ = (
        CheckConstraint("contact_preference IN ('whatsapp', 'calls_only')", name="ck_customers_pref"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    supabase_uid: Mapped[str | None] = mapped_column(String(36), unique=True, nullable=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    phone: Mapped[str] = mapped_column(String(15), unique=True, nullable=False, index=True)
    contact_preference: Mapped[str] = mapped_column(String(20), nullable=False, default="whatsapp")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    vehicles: Mapped[list["Vehicle"]] = relationship(back_populates="customer")
    jobs: Mapped[list["Job"]] = relationship(back_populates="customer")


class Vehicle(Base):
    __tablename__ = "vehicles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    customer_id: Mapped[str] = mapped_column(String(36), ForeignKey("customers.id", ondelete="RESTRICT"), nullable=False)
    registration_number: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    model: Mapped[str] = mapped_column(String(100), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    customer: Mapped["Customer"] = relationship(back_populates="vehicles")
    jobs: Mapped[list["Job"]] = relationship(back_populates="vehicle")


class Job(Base):
    __tablename__ = "jobs"
    __table_args__ = (
        CheckConstraint("bay_number IS NULL OR (bay_number BETWEEN 1 AND 4)", name="ck_jobs_bay"),
        CheckConstraint("kilometres >= 0", name="ck_jobs_km"),
        CheckConstraint("estimated_cost >= 0", name="ck_jobs_est_cost"),
        CheckConstraint("final_amount IS NULL OR final_amount >= 0", name="ck_jobs_final_amt"),
        CheckConstraint("status IN ('received', 'in_progress', 'ready', 'delivered')", name="ck_jobs_status"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    job_number: Mapped[str] = mapped_column(String(30), unique=True, nullable=False, index=True)
    public_token: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    customer_id: Mapped[str] = mapped_column(String(36), ForeignKey("customers.id", ondelete="RESTRICT"), nullable=False)
    vehicle_id: Mapped[str] = mapped_column(String(36), ForeignKey("vehicles.id", ondelete="RESTRICT"), nullable=False)
    created_by: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    assigned_mechanic_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    bay_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    kilometres: Mapped[int] = mapped_column(Integer, nullable=False)
    service_type: Mapped[str] = mapped_column(String(80), nullable=False)
    complaints: Mapped[str] = mapped_column(Text, nullable=False)
    estimated_cost: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    final_amount: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    promised_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="received")
    waiting_for_approval: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    waiting_for_part: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    waiting_part_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    ready_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    delivered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_disputed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    dispute_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    customer: Mapped["Customer"] = relationship(back_populates="jobs")
    vehicle: Mapped["Vehicle"] = relationship(back_populates="jobs")
    creator: Mapped["User"] = relationship(foreign_keys=[created_by])
    assigned_mechanic: Mapped["User | None"] = relationship(foreign_keys=[assigned_mechanic_id])
    extra_work: Mapped[list["ExtraWork"]] = relationship(back_populates="job", cascade="all, delete-orphan")
    contact_attempts: Mapped[list["ContactAttempt"]] = relationship(back_populates="job", cascade="all, delete-orphan")
    job_parts: Mapped[list["JobPart"]] = relationship(back_populates="job", cascade="all, delete-orphan")
    payments: Mapped[list["Payment"]] = relationship(back_populates="job", cascade="all, delete-orphan")
    status_history: Mapped[list["StatusHistory"]] = relationship(back_populates="job", cascade="all, delete-orphan")


class ExtraWork(Base):
    __tablename__ = "extra_work"
    __table_args__ = (
        CheckConstraint("estimated_price > 0", name="ck_extra_work_price"),
        CheckConstraint("approval_status IN ('pending', 'approved', 'rejected')", name="ck_extra_work_status"),
        CheckConstraint("approval_method IS NULL OR approval_method IN ('customer_link', 'phone')", name="ck_extra_work_method"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    job_id: Mapped[str] = mapped_column(String(36), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    estimated_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    approval_status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending")
    approval_method: Mapped[str | None] = mapped_column(String(20), nullable=True)
    recorded_by: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    work_started: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    job: Mapped["Job"] = relationship(back_populates="extra_work")
    recorder: Mapped["User | None"] = relationship(foreign_keys=[recorded_by])


class ContactAttempt(Base):
    __tablename__ = "contact_attempts"
    __table_args__ = (
        CheckConstraint("outcome IN ('no_answer', 'busy', 'switched_off', 'reached')", name="ck_contact_outcome"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    job_id: Mapped[str] = mapped_column(String(36), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False)
    attempted_by: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    outcome: Mapped[str] = mapped_column(String(20), nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    attempted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    job: Mapped["Job"] = relationship(back_populates="contact_attempts")
    user: Mapped["User"] = relationship(foreign_keys=[attempted_by])


class Part(Base):
    __tablename__ = "parts"
    __table_args__ = (
        CheckConstraint("quantity >= 0", name="ck_parts_qty"),
        CheckConstraint("low_stock_threshold >= 0", name="ck_parts_thresh"),
        CheckConstraint("unit_price >= 0", name="ck_parts_price"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    sku: Mapped[str] = mapped_column(String(60), unique=True, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    low_stock_threshold: Mapped[int] = mapped_column(Integer, nullable=False, default=5)
    unit_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)


class JobPart(Base):
    __tablename__ = "job_parts"
    __table_args__ = (
        CheckConstraint("quantity_used > 0", name="ck_job_parts_qty"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    job_id: Mapped[str] = mapped_column(String(36), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False)
    part_id: Mapped[str] = mapped_column(String(36), ForeignKey("parts.id", ondelete="RESTRICT"), nullable=False)
    quantity_used: Mapped[int] = mapped_column(Integer, nullable=False)
    out_of_stock_event: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    job: Mapped["Job"] = relationship(back_populates="job_parts")
    part: Mapped["Part"] = relationship()


class Payment(Base):
    __tablename__ = "payments"
    __table_args__ = (
        CheckConstraint("amount > 0", name="ck_payments_amt"),
        CheckConstraint("mode IN ('upi', 'cash', 'udhaar')", name="ck_payments_mode"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    job_id: Mapped[str] = mapped_column(String(36), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    mode: Mapped[str] = mapped_column(String(20), nullable=False)
    is_settlement: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    recorded_by: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    paid_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    job: Mapped["Job"] = relationship(back_populates="payments")
    recorder: Mapped["User"] = relationship(foreign_keys=[recorded_by])


class StatusHistory(Base):
    __tablename__ = "status_history"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    job_id: Mapped[str] = mapped_column(String(36), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False)
    old_status: Mapped[str | None] = mapped_column(String(20), nullable=True)
    new_status: Mapped[str] = mapped_column(String(20), nullable=False)
    changed_by: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    changed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    job: Mapped["Job"] = relationship(back_populates="status_history")
    user: Mapped["User"] = relationship(foreign_keys=[changed_by])


class Booking(Base):
    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint("contact_preference IN ('whatsapp', 'calls_only')", name="ck_bookings_pref"),
        CheckConstraint("status IN ('pending', 'confirmed', 'converted', 'cancelled')", name="ck_bookings_status"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    booking_code: Mapped[str] = mapped_column(String(30), unique=True, nullable=False, index=True)
    customer_name: Mapped[str] = mapped_column(String(120), nullable=False)
    phone: Mapped[str] = mapped_column(String(15), nullable=False)
    contact_preference: Mapped[str] = mapped_column(String(20), nullable=False, default="whatsapp")
    registration_number: Mapped[str] = mapped_column(String(20), nullable=False)
    model: Mapped[str] = mapped_column(String(100), nullable=False)
    service_type: Mapped[str] = mapped_column(String(80), nullable=False)
    complaints: Mapped[str] = mapped_column(Text, nullable=False)
    slot_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending")
    job_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("jobs.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class LoyaltyTransaction(Base):
    __tablename__ = "loyalty_transactions"
    __table_args__ = (
        CheckConstraint("txn_type IN ('earn', 'redeem', 'adjust')", name="ck_loyalty_type"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    customer_id: Mapped[str] = mapped_column(String(36), ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    job_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("jobs.id", ondelete="SET NULL"), nullable=True)
    points: Mapped[int] = mapped_column(Integer, nullable=False)
    txn_type: Mapped[str] = mapped_column(String(20), nullable=False)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class LedgerEntry(Base):
    __tablename__ = "ledger_entries"
    __table_args__ = (
        CheckConstraint("entry_type IN ('income', 'expense')", name="ck_ledger_type"),
        CheckConstraint("amount > 0", name="ck_ledger_amount"),
        CheckConstraint("mode IN ('upi', 'cash', 'bank')", name="ck_ledger_mode"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    entry_type: Mapped[str] = mapped_column(String(20), nullable=False)
    category: Mapped[str] = mapped_column(String(40), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    mode: Mapped[str] = mapped_column(String(20), nullable=False)
    reference_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    entry_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    recorded_by: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class Invoice(Base):
    __tablename__ = "invoices"
    __table_args__ = (
        CheckConstraint("subtotal >= 0", name="ck_invoices_sub"),
        CheckConstraint("discount_amount >= 0", name="ck_invoices_disc"),
        CheckConstraint("gst_amount >= 0", name="ck_invoices_gst"),
        CheckConstraint("total_amount >= 0", name="ck_invoices_total"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    job_id: Mapped[str] = mapped_column(String(36), ForeignKey("jobs.id", ondelete="CASCADE"), unique=True, nullable=False)
    invoice_number: Mapped[str] = mapped_column(String(30), unique=True, nullable=False)
    subtotal: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    discount_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=Decimal("0.00"))
    gst_rate: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False, default=Decimal("18.00"))
    gst_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    total_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    issued_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
