# API Contract — Patil Auto Care (Phase 1)

> **Base URL:** `/api`  
> **Docs:** FastAPI Swagger UI at `/docs`  
> **Auth:** JWT Bearer token in `Authorization: Bearer <token>` for staff endpoints. Customer endpoints use a private, unguessable `public_token` in the URL path (no password).

---

## Common Error Responses & Validation Rules

| Status | Meaning | Example `detail` message |
| :--- | :--- | :--- |
| `401` | Missing/invalid/expired token | `"Invalid username or password"` / `"Authentication required"` |
| `403` | Role lacks permission | `"Only owner can access monthly reports"` |
| `404` | Resource or token not found | `"Job not found"` |
| `409` | Conflict / Business rule violation | `"Extra work cannot start without customer approval"` |
| `422` | Pydantic validation error | `"Bay number must be between 1 and 4"` |

---

## 1. Authentication & Staff (`/api/auth`, `/api/staff`)

### `POST /api/auth/login`
- **Access:** Public
- **Request:** `{ "username": "rekha", "password": "..." }`
- **Response `200`:** `{ "access_token": "...", "token_type": "bearer", "user": { "id": "uuid", "name": "Rekha Jadhav", "role": "advisor" } }`
- **Errors:** `401` (`"Invalid username or password"`), `422`

### `GET /api/staff`
- **Access:** `owner` (also `head_mechanic` can list active mechanics for assignment)
- **Response `200`:** `[ { "id": "uuid", "name": "Imran Shaikh", "username": "imran", "role": "head_mechanic", "is_active": true } ]`
- **Errors:** `401`, `403`

### `POST /api/staff`
- **Access:** `owner`
- **Request:** `{ "name": "Ramesh Pawar", "username": "ramesh", "password": "...", "role": "mechanic" }`
- **Response `201`:** Created staff object (without `password_hash`).
- **Errors:** `401`, `403`, `409` (`"Username already exists"`), `422`

### `PATCH /api/staff/{user_id}`
- **Access:** `owner`
- **Request:** `{ "is_active": false, "role": "mechanic" }`
- **Response `200`:** Updated staff object.
- **Errors:** `401`, `403`, `404`, `422`

---

## 2. Vehicles & Customers Lookup (`/api/vehicles`)

### `GET /api/vehicles/lookup?reg=MH15AB1234`
- **Access:** `owner`, `advisor`
- **Response `200`:** `{ "found": true, "vehicle": { "id": "uuid", "registration_number": "MH15AB1234", "model": "Activa 6G" }, "customer": { "id": "uuid", "name": "Rahul Deshmukh", "phone": "9800000001", "contact_preference": "whatsapp" } }`
- **Note:** Returns `{ "found": false }` with `200` if new vehicle.
- **Errors:** `401`, `403`, `422`

---

## 3. Jobs (`/api/jobs`)

### `GET /api/jobs`
- **Access:** `owner`, `advisor`, `head_mechanic`
- **Query Params:** `?q=<reg_or_phone>&status=<status>&date=today|YYYY-MM-DD&filter=late|waiting|ready`
- **Response `200`:** List of job summaries (ordered by `created_at` desc, includes `waiting_for_approval`, `waiting_for_part`, `is_late`, `bay_number`, `assigned_mechanic_name`, `public_token`).
- **Errors:** `401`, `403`

### `POST /api/jobs`
- **Access:** `advisor`, `owner`
- **Request:**
  ```json
  {
    "customer_name": "Rahul Deshmukh",
    "phone": "9800000001",
    "contact_preference": "whatsapp",
    "registration_number": "MH15AB1234",
    "model": "Activa 6G",
    "kilometres": 14200,
    "service_type": "General Service",
    "complaints": "Engine vibration and front brake noise",
    "estimated_cost": 850,
    "promised_at": "2026-12-29T13:00:00+05:30"
  }
  ```
- **Validation:** `phone` must be 10 digits; `kilometres >= 0`; `estimated_cost >= 0`; `contact_preference` in `["whatsapp", "calls_only"]`.
- **Response `201`:** Full job object with auto-generated `job_number` (`PAC-YYYYMMDD-NNN`) and `public_token`.
- **Errors:** `401`, `403`, `422`

### `GET /api/jobs/{job_id}`
- **Access:** `owner`, `advisor`, `head_mechanic`
- **Response `200`:** Full job detail including `extra_work[]`, `job_parts[]`, `payments[]`, `contact_attempts[]`, `status_history[]`, and `whatsapp_ready_url` (if `whatsapp` preference).
- **Errors:** `401`, `403`, `404`

### `PATCH /api/jobs/{job_id}/assign`
- **Access:** `head_mechanic`, `owner`
- **Request:** `{ "assigned_mechanic_id": "uuid", "bay_number": 2, "estimated_cost": 950 }`
- **Validation:** `bay_number` 1–4.
- **Response `200`:** Updated job object.
- **Errors:** `401`, `403`, `404`, `422`

### `PATCH /api/jobs/{job_id}/status`
- **Access:** `head_mechanic`, `advisor`, `owner`
- **Request:**
  ```json
  {
    "status": "in_progress",
    "waiting_for_part": true,
    "waiting_part_reason": "Front brake pad out of stock",
    "note": "Started oil change"
  }
  ```
- **Rules:**
  - Cannot mark `delivered` via this endpoint without payment recorded (use `/deliver`).
  - Sets `ready_at` when transitioning to `ready`.
- **Response `200`:** Updated job object.
- **Errors:** `401`, `403`, `404`, `409`, `422`

### `POST /api/jobs/{job_id}/contact-attempts`
- **Access:** `advisor`, `owner`
- **Request:** `{ "outcome": "no_answer", "note": "Called twice at 11:45 am" }`
- **Response `201`:** Created contact attempt record.
- **Errors:** `401`, `403`, `404`, `422`

### `PATCH /api/jobs/{job_id}/dispute`
- **Access:** `advisor`, `owner`
- **Request:** `{ "is_disputed": true, "dispute_note": "Customer questioned brake pad charge" }`
- **Response `200`:** Updated job object.
- **Errors:** `401`, `403`, `404`, `422`

---

## 4. Extra Work & Approvals (`/api/jobs/{job_id}/extra-work`, `/api/extra-work`)

### `POST /api/jobs/{job_id}/extra-work`
- **Access:** `head_mechanic`, `owner`
- **Request:** `{ "description": "Front brake pad replacement", "estimated_price": 450 }`
- **Side Effect:** Automatically sets `jobs.waiting_for_approval = true`.
- **Response `201`:** Created `extra_work` item (`approval_status = "pending"`, `work_started = false`).
- **Errors:** `401`, `403`, `404`, `422` (`"Estimated price must be greater than 0"`)

### `POST /api/extra-work/{extra_work_id}/decision`
- **Access:** `advisor`, `owner` (for phone approvals recorded by Rekha)
- **Request:** `{ "decision": "approved", "method": "phone" }` (or `"rejected"`)
- **Response `200`:** Updated `extra_work` item with `recorded_by`, `decided_at`; updates `jobs.waiting_for_approval` if no pending items remain.
- **Errors:** `401`, `403`, `404`, `409` (`"Decision already recorded"`), `422`

### `PATCH /api/extra-work/{extra_work_id}/start`
- **Access:** `head_mechanic`, `owner`
- **Rule:** If `approval_status != "approved"`, returns **`409 Conflict`** (`"Extra work cannot start without customer approval"`).
- **Response `200`:** `{ "id": "uuid", "work_started": true }`
- **Errors:** `401`, `403`, `404`, `409`

---

## 5. Customer Public Link (`/api/public/jobs/{public_token}`)

### `GET /api/public/jobs/{public_token}`
- **Access:** Public (scoped strictly to the single job matching `public_token`; never exposes other customers' jobs or internal staff notes).
- **Response `200`:** `{ "job_number": "PAC-...", "vehicle_model": "Pulsar 150", "registration_number": "MH15CD5678", "status": "in_progress", "waiting_for_approval": true, "waiting_for_part": false, "estimated_cost": 850, "promised_at": "...", "extra_work": [...] }`
- **Errors:** `404` (`"Job not found"`)

### `POST /api/public/jobs/{public_token}/extra-work/{extra_work_id}/decision`
- **Access:** Public (must match `public_token` AND `extra_work.job_id == job.id`; otherwise `404`).
- **Request:** `{ "decision": "approved" }` (or `"rejected"`)
- **Response `200`:** Updated `extra_work` item (`approval_method = "customer_link"`, `decided_at = now`).
- **Errors:** `404`, `409` (`"Decision already recorded"`), `422`

---

## 6. Parts & Inventory (`/api/parts`, `/api/jobs/{job_id}/parts`)

### `GET /api/parts`
- **Access:** `owner`, `head_mechanic`
- **Query Params:** `?low_stock=true`
- **Response `200`:** List of parts with `id`, `name`, `sku`, `quantity`, `low_stock_threshold`, `unit_price`, `is_low_stock`.

### `POST /api/parts` / `PATCH /api/parts/{part_id}`
- **Access:** `owner` (add new parts or restock/adjust `quantity` and `low_stock_threshold`).
- **Response `201` / `200`:** Part object.
- **Errors:** `401`, `403`, `404`, `409` (`"Part SKU already exists"`), `422`

### `POST /api/jobs/{job_id}/parts`
- **Access:** `head_mechanic`, `owner`
- **Request:** `{ "part_id": "uuid", "quantity_used": 1, "note": "Replaced front pad" }`
- **Behavior:**
  - If `part.quantity >= quantity_used`: deducts stock, logs `job_parts` (`out_of_stock_event = false`).
  - If `part.quantity < quantity_used`: logs `job_parts` with `out_of_stock_event = true`, sets `jobs.waiting_for_part = true`, and returns `201` with `out_of_stock: true` (or `409` if caller requests strict mode; default logs the out-of-stock event).
- **Errors:** `401`, `403`, `404`, `422`

---

## 7. Payments, Udhaar & Delivery (`/api/jobs/{job_id}/deliver`, `/api/payments`)

### `POST /api/jobs/{job_id}/deliver`
- **Access:** `advisor`, `owner`
- **Request:**
  ```json
  {
    "final_amount": 1300,
    "payments": [
      { "mode": "upi", "amount": 800 },
      { "mode": "udhaar", "amount": 500 }
    ]
  }
  ```
- **Validation:** Sum of `payments[].amount` must equal `final_amount`; `final_amount >= 0`.
- **Response `200`:** Updated job (`status = "delivered"`, `delivered_at = now`) + created payment rows.
- **Errors:** `401`, `403`, `404`, `409` (`"Job is already delivered"`), `422` (`"Payment amounts must equal final amount"`)

### `GET /api/payments/udhaar`
- **Access:** `owner`, `advisor`
- **Response `200`:** Pending *udhaar* grouped by customer: `customer_id`, `customer_name`, `phone`, `total_udhaar`, `total_settled`, `balance_due`, `oldest_unpaid_days`, `jobs[]`.

### `POST /api/payments/udhaar/{job_id}/settle`
- **Access:** `advisor`, `owner`
- **Request:** `{ "mode": "upi", "amount": 500 }`
- **Validation:** `amount > 0` and `amount <= remaining_udhaar_balance`.
- **Response `201`:** Created settlement payment row (`is_settlement = true`).
- **Errors:** `401`, `403`, `404`, `422` (`"Settlement amount exceeds pending udhaar balance"`)

---

## 8. Owner Dashboard & Monthly Report (`/api/owner`)

### `GET /api/owner/dashboard`
- **Access:** `owner`
- **Response `200`:**
  ```json
  {
    "ongoing_today": 8,
    "late_today": 2,
    "ready_for_pickup": 3,
    "waiting_approval_or_part": 3,
    "pending_udhaar_amount": 4250,
    "low_stock_count": 4
  }
  ```

### `GET /api/owner/reports/monthly?month=2026-12`
- **Access:** `owner`
- **Response `200`:**
  ```json
  {
    "month": "2026-12",
    "jobs_completed": 142,
    "late_jobs_count": 18,
    "late_jobs": [ { "job_number": "PAC-...", "delay_minutes": 25, "reason": "Waiting for approval" } ],
    "collected_by_mode": { "upi": 84500, "cash": 21200 },
    "udhaar_outstanding": 4250,
    "extra_work_approvals": 19,
    "extra_work_rejections": 4,
    "disputes_count": 1,
    "out_of_stock_events": 6
  }
  ```

### `GET /api/owner/reports/monthly/csv?month=2026-12`
- **Access:** `owner`
- **Response `200`:** `text/csv` attachment (`patil-auto-care-2026-12.csv`).
