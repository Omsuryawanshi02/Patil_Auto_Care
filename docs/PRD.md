# Product Requirements Document (PRD): Patil Auto Care

> **Status:** Draft — Awaiting user approval before proceeding to Stage 2 (Design Pack).  
> **Source:** `MASTER_PROMPT.md`

---

## 1. Overview & Business Context

**Patil Auto Care** (fictional) is a two-wheeler service centre located on Gangapur Road, Nashik.

- **Operating Hours:** 9:30 am – 7:30 pm, Tuesday to Sunday (closed Mondays)
- **Capacity & Volume:** ~25 to 30 bikes per day across 4 service bays
- **Team:**
  - **Sanjay Patil** — Owner (Admin)
  - **Rekha Jadhav** — Service Advisor
  - **Imran Shaikh** — Head Mechanic
  - **3 additional mechanics**
- **Payment Modes:** Mostly UPI, some cash, some pay later (*udhaar*)
- **Hardware & Environment:**
  - Rekha primarily uses her mobile phone.
  - The counter PC is slow but runs Google Chrome.
  - use only business whatsapp and call for communication  
- **Current Tools:** Paper job cards, a physical register, a parts notebook, and WhatsApp Business.

---

## 2. Problem Statement

Rekha needs a fast, reliable way to track and show each bike's live status and record customer approvals for extra work.

### Observed Pain Points
- **Status inquiries:** 9 of 14 phone calls in one observed hour asked *"is my bike ready?"*
- **Delays:** 5 of 10 sampled jobs were more than 15 minutes late (3 waited for customer approval, 2 waited for a part, and 1 job had both).
- **Approval disputes:** 4 disputes about extra work were recorded in December with no written record of customer approval.
- **Lost records:** 6 bikes in December had no job card found at delivery.

### Success Constraint
> **Speed rule:** The system must be faster than paper for Rekha, or she will revert to the physical book.

---

## 3. Target Users & Role-Based Access

Each role has its own login or entry page and sees only what it needs. **Access control must be enforced in the backend**, not merely by hiding UI buttons.

| Role | Pages | Permissions & Capabilities |
| :--- | :--- | :--- |
| **Owner (Admin)** | Dashboard, Inventory, Payments, Monthly Report, Staff Accounts | View all data across the centre; manage staff accounts. |
| **Service Advisor** | Today's Job Board, New Job Card, Job Detail, Payments | Create jobs, record phone approvals, message/call customers, bill and mark delivered. |
| **Head Mechanic** | Job Queue, Job Detail, Parts | Assign mechanic and bay, update job status, add extra work with cost estimate, request parts. |
| **Customer** | My Bike (status page), Online Booking, Loyalty Points | View **own job only** via a private, hard-to-guess link (no password); view estimate; approve or reject extra work; book service slots online; view/use loyalty points. |

*Note: Customers who do not use the web link are handled by phone, and Rekha records their approval/rejection on their behalf.*

---

## 4. Core Workflow & Job Statuses

### End-to-End Flow
1. **Arrival:** Customer arrives with their two-wheeler.
2. **Job Card Creation (Advisor):** Rekha enters:
   - Customer name & mobile number
   - Vehicle registration number, model, & kilometres
   - Complaints & service type
   - Estimated cost & promised ready time
   - Contact preference (`WhatsApp` or `Calls only`)
   - *Returning vehicles:* Entering a known registration number auto-fills known customer/vehicle details.
3. **Inspection & Assignment (Head Mechanic):** Imran confirms or updates the estimate, assigns a mechanic and one of the 4 bays, and checks parts availability.
4. **Work Starts:** Job moves to `in progress`.
5. **Extra Work Discovered:**
   - Mechanic adds the extra work item and estimated price.
   - Job shows `waiting for approval`.
   - Customer approves or rejects via their private link or by phone.
   - System saves: **answer, price, timestamp, method (link/phone), and who recorded it**.
   - **Rule:** No extra work may start without an explicit `yes` approval.
6. **Unreachable Customer:**
   - Job remains flagged (`waiting for approval`).
   - Each contact attempt is recorded.
   - Extra work is **not** performed.
7. **Out-of-Stock Part:**
   - Job shows `waiting for part` and records the reason / requested part.
   - *Note:* A job can be waiting for **both** approval and a part simultaneously.
8. **Ready for Pickup:**
   - Job is marked `ready`.
   - Advisor contacts the customer according to their preference:
     - **WhatsApp:** One-tap click-to-chat link with pre-filled status/pickup message.
     - **Calls only:** Direct call action.
9. **Billing & Delivery:**
   - Advisor records the final amount and payment mode (`UPI`, `Cash`, or `Udhaar`), then marks the job `delivered`.

### Job Statuses
- `received`
- `in progress`
- `waiting for approval`
- `waiting for part`
- `ready`
- `delivered`

*(A job must support simultaneous `waiting for approval` and `waiting for part` states/flags.)*

---

## 5. Functional Requirements (Build Order)

### Phase A: Core
- **Automated Job Card:**
  - Auto-generated job number and creation timestamp.
  - Searchable by vehicle registration number or customer phone number (handles similar registration numbers and lost paper job cards).
  - Printable or shareable (for counter PC / WhatsApp).
- **Live Job Board:**
  - Status changes made by any role appear on all dashboards within a few seconds (polling is sufficient).
- **Extra-Work Approval Record:**
  - Immutable/auditable log of extra work items, cost estimates, approval/rejection, timestamp, method, and recorder.

### Phase B: Owner Dashboard
- Clean, data-first layout readable at a glance.
- Summary cards backed by live database queries (each card opens the underlying filtered list):
  1. Ongoing work today
  2. Late jobs today
  3. Ready for pickup
  4. Waiting for approval or part
  5. Pending payments
  6. Low stock

### Phase C: Payments & Inventory
- **Payments & Udhaar:**
  - Pending *udhaar* grouped/listed by customer, including partial payments and age of balance.
- **Inventory & Parts:**
  - Parts list with current quantity and low-stock threshold.
  - Stock used per job.
  - Out-of-stock events log.

### Phase D: Monthly Report
- Metrics included:
  - Jobs completed
  - Late jobs and reasons (*"Late"* = marked `ready` more than **15 minutes** after the promised time)
  - Money collected by payment mode (`UPI`, `Cash`, `Udhaar`)
  - Total *udhaar* outstanding
  - Extra-work approvals and rejections
  - Disputes
  - Out-of-stock events
- **Export:** CSV download.

### Phase E: Extended Scope (User-Requested Additions)
- **Online Booking (Main Feature — Customer):**
  - Allow customers to book service appointments online (selecting date/time slot, vehicle details, service type, and contact preference).
- **Loyalty Points (Main Feature):**
  - Track and reward customer loyalty points (earning on completed/paid services and redeeming on future visits).
- **AI Chatbot (Feature Scope):**
  - Integrated AI assistant for customer/staff queries (e.g., service status, booking help, or FAQs).
- **Full Accounting (Feature Scope):**
  - Complete accounting beyond basic *udhaar* and payment mode totals (e.g., income/expense ledger, invoicing/tax/GST summaries, profit & loss).

---

## 6. Out of Scope

*All items previously listed as out of scope (Online Booking, Loyalty Points, AI Chatbot, and Full Accounting) have been moved into the feature scope per user request. No additional exclusions are currently defined.*

---

## 7. Technical & Quality Requirements

### Architecture & Security
- **Frontend:** Next.js (React) — mobile-first for Advisor, Mechanic, and Customer pages; usable on slow Chrome counter PC.
- **Backend:** FastAPI with interactive `/docs` enabled.
- **Database:** PostgreSQL on Supabase.
- **Boundary:** Browser talks **only** to FastAPI, never directly to the database.
- **Secrets:** `DATABASE_URL` and all keys remain in `.env` (never committed).

### Data Model
- Minimum 3 related tables with primary keys, foreign keys, and constraints.
- Suggested schema: `users`, `customers`, `vehicles`, `jobs`, `extra_work`, `payments`, `parts`, `job_parts`, `status_history`.
- Sample data must be clearly fictional (no real phone or vehicle numbers).

### API & Validation
- Clear validation messages and accurate HTTP status codes: `201`, `401`, `403`, `404`, `409`, `422`.

### Testing & UX States
- At least 5 automated tests, including:
  1. A customer cannot view another customer's job.
  2. Extra work cannot start without approval.
- UI must handle loading, empty, and error states cleanly.
- Edge cases to handle:
  - Unreachable customer
  - Part out of stock
  - Similar registration numbers
  - Calls-only customer
  - Lost job card
- `README.md` with setup steps and environment variable names only.

---

## 8. Open Questions (For Review Before Stage 2)

Please confirm the following before we proceed to the Design Pack (Stage 2):

1. **Staff Authentication:** How should staff (Owner, Service Advisor, Head Mechanic) log in — username/phone + password, or a simple PIN?
2. **Other 3 Mechanics:** Do the 3 mechanics need individual login accounts, or does only Imran Shaikh (Head Mechanic) log in and assign jobs to them by name/record?
3. **Service Types:** Should service types on the job card be free-text, or a predefined dropdown (with an "Other" option)?
4. **Job Number Format:** Do you have a preferred auto-generated job number format (e.g., `PAC-YYYYMMDD-001` or sequential `#1001`)?
5. **Disputes Recording:** Since the Monthly Report tracks "disputes", should advisors/owners have a button on a job to flag/record a dispute and its note?
6. **Partial Payments & Udhaar Settlement:** Can a single job have a split payment (e.g., part UPI + part *udhaar*) and later installment payments against pending *udhaar*?
7. **Live Board Polling:** Is a 5-second polling interval acceptable for the live job board?
8. **Online Booking Rules:** How many bookings per hour/day should be allowed across the 4 bays, and do bookings require advisor confirmation?
9. **Loyalty Points Rules:** How are points earned (e.g., per ₹100 spent or per visit) and redeemed (e.g., 1 point = ₹1 discount, minimum redemption)?
10. **AI Chatbot Scope:** Should the chatbot be customer-facing (booking/status FAQ), staff-facing, or both, and which LLM provider/key will be used?
11. **Full Accounting Scope:** Does full accounting require GST invoicing, vendor/parts purchase expenses, staff salaries, and P&L statements?
