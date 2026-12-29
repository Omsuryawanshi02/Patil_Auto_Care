# Stage 2: Design Pack — Patil Auto Care (Phase 1)

> **Status:** Ready for review & instructor approval before Stage 3 (Database & Sample Data).  
> **Scope:** [PHASE_1.md](./PHASE_1.md)  
> **API Contract:** [CONTRACT.md](./CONTRACT.md)

---

## 1. Assumed Defaults for Open Questions (Confirm or Adjust)

1. **Staff Authentication:** Username + password login issuing a JWT Bearer token (`POST /api/auth/login`).
2. **Other 3 Mechanics:** Stored in `users` with `role = 'mechanic'` (can be assigned to jobs/bays by Imran Shaikh without needing to log in themselves).
3. **Service Types:** Dropdown (`General Service`, `Oil Change`, `Brake & Clutch`, `Engine / Electrical`, `Other`) plus free-text `complaints`.
4. **Job Number Format:** Auto-generated `PAC-YYYYMMDD-NNN` (e.g., `PAC-20261229-001`).
5. **Disputes Tracking:** `is_disputed` boolean + `dispute_note` on `jobs` so advisors/owners can flag disputes for the Monthly Report.
6. **Split / Partial Payments & Udhaar:** `payments` supports multiple rows per job (`upi`, `cash`, `udhaar`), and subsequent `upi`/`cash` payments settle pending `udhaar`.
7. **Live Board Polling:** 5-second polling interval on active boards and the customer status page.

---

## 2. User Stories (Phase 1)

1. **Fast Job Card Creation (Service Advisor — Rekha)**  
   *As Rekha*, when a returning customer arrives, I want typing their registration number to auto-fill their name, mobile, and bike model, and auto-generate a job number and timestamp, so creating a job card takes less than 30 seconds on my phone.
2. **Live Status & Bay Assignment (Head Mechanic — Imran)**  
   *As Imran*, I want to see the live job queue, confirm the estimate, assign a mechanic and bay (1–4), and update job statuses (`received` → `in progress` → `ready`), so Rekha's board updates within 5 seconds without her walking over to ask.
3. **Extra-Work Approval & Guardrail (Mechanic & Customer)**  
   *As Imran*, when I discover extra work (e.g., worn brake pads), I want to add the item and price estimate so the job switches to `waiting for approval` and cannot proceed with that extra work until the customer explicitly approves it.
4. **Private Customer Status & Approval Link (Customer)**  
   *As a customer*, I want to open a private, hard-to-guess link (no password) on my phone to see my bike's live status, estimated cost, and tap **Approve** or **Reject** on any extra work, so I don't need to call the workshop.
5. **Unreachable & Calls-Only Customer Handling (Service Advisor — Rekha)**  
   *As Rekha*, when a customer is `Calls only` or doesn't use the web link, I want to record each phone call attempt and log their verbal `Yes`/`No` (with timestamp and my name), while keeping unapproved extra work blocked if they are unreachable.
6. **Out-of-Stock Part Tracking (Head Mechanic — Imran)**  
   *As Imran*, when a required part is out of stock, I want to flag the job as `waiting for part` with the missing part and reason (even if it is also `waiting for approval`), so delays are accurately tracked.
7. **One-Tap Pickup Notification & Billing (Service Advisor — Rekha)**  
   *As Rekha*, when a bike is `ready`, I want a one-tap WhatsApp click-to-chat button (or phone call button for `Calls only` customers), and then record `UPI`, `Cash`, or `Udhaar` payment to mark the bike `delivered`.
8. **Lost Job Card Recovery (Service Advisor — Rekha)**  
   *As Rekha*, if a customer loses their paper slip at pickup, I want to search by their phone number or partial registration number to pull up and reprint/share their digital job card immediately.
9. **Owner At-a-Glance Dashboard & Monthly Report (Owner — Sanjay)**  
   *As Sanjay*, I want 6 live summary cards (ongoing, late >15 min, ready, waiting, pending *udhaar*, low stock) that drill down into lists, plus a Monthly Report with CSV export, so I can spot bottlenecks and disputes.

---

## 3. Screen Sketches (Wireframes)

### Sketch 1: Service Advisor — Today's Job Board (Mobile-First)
```text
+------------------------------------------+
| Patil Auto Care      [+ New Job] [Logout]|
| [Search reg no. or phone...            ] |
| Filter: [All] [Waiting] [Ready] [Late]   |
+------------------------------------------+
| PAC-20261229-001   Bay 2   [IN PROGRESS] |
| MH15AB1234 • Activa 6G • Promised 12:30  |
| Rahul Deshmukh • Calls Only              |
+------------------------------------------+
| PAC-20261229-002   Bay 1   [WAIT APPRVL] |
| MH15CD5678 • Pulsar 150    [WAIT PART]   |
| Sneha Kulkarni • WhatsApp  • Prom 1:00   |
| ! Extra work: ₹450 pending   [Log Call]  |
+------------------------------------------+
| PAC-20261229-003   Bay 4   [READY]       |
| MH15EF9012 • Splendor+     • Prom 11:30  |
| [WhatsApp Ready Msg]  [Bill & Deliver]   |
+------------------------------------------+
```

### Sketch 2: Head Mechanic — Job Detail & Extra Work (Mobile-First)
```text
+------------------------------------------+
| <- Queue   PAC-20261229-002              |
| MH15CD5678 • Pulsar 150 • 24,500 km      |
| Complaints: Front brake noise, oil leak  |
+------------------------------------------+
| Assignment & Status                      |
| Mechanic: [Ramesh v]   Bay: [Bay 1 v]    |
| Status:   [in progress v]                |
| [ ] Waiting for part                     |
|     Part/Reason: [Front brake pad OOS  ] |
+------------------------------------------+
| Parts Used                               |
| - Engine Oil 10W30 x1 (In stock: 12)     |
| [+ Request / Use Part]                   |
+------------------------------------------+
| Extra Work (Approval Required)           |
| + Front Brake Pad Replacement — ₹450     |
|   Status: PENDING (Work locked)          |
| [ + Add Extra Work Item ]                |
+------------------------------------------+
```

### Sketch 3: Customer — "My Bike" Private Status Page
```text
+------------------------------------------+
| Patil Auto Care • Gangapur Road, Nashik  |
+------------------------------------------+
| Your Bike: Pulsar 150 (MH15CD5678)       |
| Job #PAC-20261229-002                    |
|                                          |
| Status: WAITING FOR YOUR APPROVAL        |
| Promised Ready Time: 1:00 PM             |
| Base Estimate: ₹850                      |
+------------------------------------------+
| Extra Work Found                         |
| Item: Front Brake Pad Replacement        |
| Estimated Cost: ₹450                     |
| Note: Pad worn out completely            |
|                                          |
|   [  APPROVE (₹450)  ]   [  REJECT  ]    |
+------------------------------------------+
| Need help? Call counter: +91-XXXXXXXXXX  |
+------------------------------------------+
```

### Sketch 4: Owner — Dashboard & Monthly Report (Counter PC / Tablet)
```text
+-------------------------------------------------------------------+
| Patil Auto Care — Owner Dashboard   [Inventory] [Payments] [Report]|
+-------------------------------------------------------------------+
| +----------------+  +----------------+  +----------------+        |
| | Ongoing Today  |  | Late (>15 min) |  | Ready Pickup   |        |
| |       8        |  |       2        |  |       3        |        |
| +----------------+  +----------------+  +----------------+        |
| +----------------+  +----------------+  +----------------+        |
| | Waiting Appr/Pt|  | Pending Udhaar |  | Low Stock      |        |
| |       3        |  |    ₹4,250      |  |    4 parts     |        |
| +----------------+  +----------------+  +----------------+        |
+-------------------------------------------------------------------+
| Drill-Down List (e.g., Late Jobs Today)                           |
| Job #            | Reg No     | Promised | Delay Reason           |
| PAC-20261229-002 | MH15CD5678 | 1:00 PM  | Approval + Part OOS    |
+-------------------------------------------------------------------+
```

---

## 4. Database Diagram (PostgreSQL / Supabase)

```mermaid
erDiagram
    users ||--o{ jobs : "creates / assigned"
    users ||--o{ extra_work : "records_approval"
    users ||--o{ status_history : "changes"
    customers ||--o{ vehicles : "owns"
    customers ||--o{ jobs : "books"
    vehicles ||--o{ jobs : "serviced_in"
    jobs ||--o{ extra_work : "has"
    jobs ||--o{ payments : "settled_by"
    jobs ||--o{ job_parts : "consumes"
    parts ||--o{ job_parts : "used_in"
    jobs ||--o{ status_history : "tracks"
    jobs ||--o{ contact_attempts : "logs"

    users {
        uuid id PK
        text name
        text username UK
        text password_hash
        text role "owner|advisor|head_mechanic|mechanic"
        boolean is_active
        timestamptz created_at
    }
    customers {
        uuid id PK
        text name
        text phone UK
        text contact_preference "whatsapp|calls_only"
        timestamptz created_at
    }
    vehicles {
        uuid id PK
        uuid customer_id FK
        text registration_number UK
        text model
        timestamptz created_at
    }
    jobs {
        uuid id PK
        text job_number UK
        text public_token UK
        uuid customer_id FK
        uuid vehicle_id FK
        uuid created_by FK
        uuid assigned_mechanic_id FK
        int bay_number "1..4"
        int kilometres
        text service_type
        text complaints
        numeric estimated_cost
        numeric final_amount
        timestamptz promised_at
        text status "received|in_progress|ready|delivered"
        boolean waiting_for_approval
        boolean waiting_for_part
        text waiting_part_reason
        timestamptz ready_at
        timestamptz delivered_at
        boolean is_disputed
        text dispute_note
        timestamptz created_at
    }
    extra_work {
        uuid id PK
        uuid job_id FK
        text description
        numeric estimated_price
        text approval_status "pending|approved|rejected"
        text approval_method "customer_link|phone"
        uuid recorded_by FK
        timestamptz decided_at
        boolean work_started
        timestamptz created_at
    }
    contact_attempts {
        uuid id PK
        uuid job_id FK
        uuid attempted_by FK
        text outcome "no_answer|busy|switched_off|reached"
        text note
        timestamptz attempted_at
    }
    parts {
        uuid id PK
        text name UK
        text sku UK
        int quantity
        int low_stock_threshold
        numeric unit_price
        timestamptz updated_at
    }
    job_parts {
        uuid id PK
        uuid job_id FK
        uuid part_id FK
        int quantity_used
        boolean out_of_stock_event
        text note
        timestamptz created_at
    }
    payments {
        uuid id PK
        uuid job_id FK
        numeric amount
        text mode "upi|cash|udhaar"
        boolean is_settlement
        uuid recorded_by FK
        timestamptz paid_at
    }
    status_history {
        uuid id PK
        uuid job_id FK
        text old_status
        text new_status
        uuid changed_by FK
        text note
        timestamptz changed_at
    }
```

---

## 5. How to Review Stage 2
1. Read through this Design Pack and [CONTRACT.md](./CONTRACT.md).
2. Confirm the assumed defaults in Section 1 (or tell me what to change).
3. Confirm that you/your instructor approve the problem statement and designs so we can proceed to **Stage 3 (Database & Sample Data)**.

**Suggested Commit Message (after Stage 2 approval):**  
`docs: add Stage 2 design pack and API contract for Phase 1`
