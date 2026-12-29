-- Patil Auto Care (Phase 1) — PostgreSQL / Supabase Schema

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    username VARCHAR(60) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('owner', 'advisor', 'head_mechanic', 'mechanic', 'customer')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    phone VARCHAR(15) NOT NULL UNIQUE,
    contact_preference VARCHAR(20) NOT NULL CHECK (contact_preference IN ('whatsapp', 'calls_only')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicles (
    id VARCHAR(36) PRIMARY KEY,
    customer_id VARCHAR(36) NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    registration_number VARCHAR(20) NOT NULL UNIQUE,
    model VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jobs (
    id VARCHAR(36) PRIMARY KEY,
    job_number VARCHAR(30) NOT NULL UNIQUE,
    public_token VARCHAR(64) NOT NULL UNIQUE,
    customer_id VARCHAR(36) NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    vehicle_id VARCHAR(36) NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
    created_by VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    assigned_mechanic_id VARCHAR(36) NULL REFERENCES users(id) ON DELETE SET NULL,
    bay_number INTEGER NULL CHECK (bay_number BETWEEN 1 AND 4),
    kilometres INTEGER NOT NULL CHECK (kilometres >= 0),
    service_type VARCHAR(80) NOT NULL,
    complaints TEXT NOT NULL,
    estimated_cost NUMERIC(10, 2) NOT NULL CHECK (estimated_cost >= 0),
    final_amount NUMERIC(10, 2) NULL CHECK (final_amount >= 0),
    promised_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'in_progress', 'ready', 'delivered')),
    waiting_for_approval BOOLEAN NOT NULL DEFAULT FALSE,
    waiting_for_part BOOLEAN NOT NULL DEFAULT FALSE,
    waiting_part_reason TEXT NULL,
    ready_at TIMESTAMPTZ NULL,
    delivered_at TIMESTAMPTZ NULL,
    is_disputed BOOLEAN NOT NULL DEFAULT FALSE,
    dispute_note TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS extra_work (
    id VARCHAR(36) PRIMARY KEY,
    job_id VARCHAR(36) NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    estimated_price NUMERIC(10, 2) NOT NULL CHECK (estimated_price > 0),
    approval_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
    approval_method VARCHAR(20) NULL CHECK (approval_method IN ('customer_link', 'phone')),
    recorded_by VARCHAR(36) NULL REFERENCES users(id) ON DELETE SET NULL,
    decided_at TIMESTAMPTZ NULL,
    work_started BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_attempts (
    id VARCHAR(36) PRIMARY KEY,
    job_id VARCHAR(36) NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    attempted_by VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    outcome VARCHAR(20) NOT NULL CHECK (outcome IN ('no_answer', 'busy', 'switched_off', 'reached')),
    note TEXT NULL,
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS parts (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    sku VARCHAR(60) NOT NULL UNIQUE,
    quantity INTEGER NOT NULL CHECK (quantity >= 0),
    low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_parts (
    id VARCHAR(36) PRIMARY KEY,
    job_id VARCHAR(36) NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    part_id VARCHAR(36) NOT NULL REFERENCES parts(id) ON DELETE RESTRICT,
    quantity_used INTEGER NOT NULL CHECK (quantity_used > 0),
    out_of_stock_event BOOLEAN NOT NULL DEFAULT FALSE,
    note TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(36) PRIMARY KEY,
    job_id VARCHAR(36) NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    mode VARCHAR(20) NOT NULL CHECK (mode IN ('upi', 'cash', 'udhaar')),
    is_settlement BOOLEAN NOT NULL DEFAULT FALSE,
    recorded_by VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS status_history (
    id VARCHAR(36) PRIMARY KEY,
    job_id VARCHAR(36) NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    old_status VARCHAR(20) NULL,
    new_status VARCHAR(20) NOT NULL,
    changed_by VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    note TEXT NULL,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- Phase 2 Tables: Booking, Loyalty, Accounting
-- ==========================================

CREATE TABLE IF NOT EXISTS bookings (
    id VARCHAR(36) PRIMARY KEY,
    booking_code VARCHAR(30) NOT NULL UNIQUE,
    customer_name VARCHAR(120) NOT NULL,
    phone VARCHAR(15) NOT NULL,
    contact_preference VARCHAR(20) NOT NULL CHECK (contact_preference IN ('whatsapp', 'calls_only')),
    registration_number VARCHAR(20) NOT NULL,
    model VARCHAR(100) NOT NULL,
    service_type VARCHAR(80) NOT NULL,
    complaints TEXT NOT NULL,
    slot_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'converted', 'cancelled')),
    job_id VARCHAR(36) NULL REFERENCES jobs(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS loyalty_transactions (
    id VARCHAR(36) PRIMARY KEY,
    customer_id VARCHAR(36) NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    job_id VARCHAR(36) NULL REFERENCES jobs(id) ON DELETE SET NULL,
    points INTEGER NOT NULL,
    txn_type VARCHAR(20) NOT NULL CHECK (txn_type IN ('earn', 'redeem', 'adjust')),
    note TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ledger_entries (
    id VARCHAR(36) PRIMARY KEY,
    entry_type VARCHAR(20) NOT NULL CHECK (entry_type IN ('income', 'expense')),
    category VARCHAR(40) NOT NULL,
    amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    mode VARCHAR(20) NOT NULL CHECK (mode IN ('upi', 'cash', 'bank')),
    reference_id VARCHAR(36) NULL,
    description TEXT NOT NULL,
    entry_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    recorded_by VARCHAR(36) NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoices (
    id VARCHAR(36) PRIMARY KEY,
    job_id VARCHAR(36) NOT NULL UNIQUE REFERENCES jobs(id) ON DELETE CASCADE,
    invoice_number VARCHAR(30) NOT NULL UNIQUE,
    subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
    discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18.00,
    gst_amount NUMERIC(10, 2) NOT NULL CHECK (gst_amount >= 0),
    total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
