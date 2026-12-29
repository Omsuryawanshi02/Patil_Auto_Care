# Phase 1: Core Service Centre Operations (MVP)

> **Goal:** Replace paper job cards, the physical register, and the parts notebook with a fast, mobile-first system that eliminates status-inquiry calls, tracks extra-work approvals, and gives the owner real-time visibility.  
> **Reference:** [PRD.md](./PRD.md)

---

## 1. Scope & Roles

### Roles Included
- **Owner (Admin) — Sanjay Patil:** Dashboard, Inventory, Payments, Monthly Report, Staff Accounts.
- **Service Advisor — Rekha Jadhav:** Today's Job Board, New Job Card, Job Detail, Payments.
- **Head Mechanic — Imran Shaikh:** Job Queue, Job Detail, Parts.
- **Customer:** Private, hard-to-guess "My Bike" status link (no password) to view job status, estimate, and approve/reject extra work.

*All role permissions are enforced in the FastAPI backend.*

---

## 2. Features in Phase 1

### A. Core Job Flow
1. **Automated Job Card:**
   - Auto-generated job number and creation timestamp.
   - Fields: customer name, mobile, registration number, model, kilometres, complaints, service type, estimated cost, promised time, contact preference (`WhatsApp` or `Calls only`).
   - Returning registration number auto-fills known customer/vehicle details.
   - Searchable by registration number or phone (handles similar registration numbers and lost job cards).
   - Printable / shareable view.
2. **Live Job Board:**
   - Status changes by any role appear on all dashboards within seconds via polling.
   - Supports all 6 statuses: `received`, `in progress`, `waiting for approval`, `waiting for part`, `ready`, `delivered`.
   - Supports simultaneous `waiting for approval` and `waiting for part` flags.
3. **Inspection & Assignment:**
   - Head mechanic confirms estimate, assigns mechanic and bay (1–4), and checks parts.
4. **Extra-Work Approval Record:**
   - Mechanic adds extra work item and cost estimate → job flagged `waiting for approval`.
   - Customer approves/rejects via private link or by phone (recorded by Rekha).
   - Saves: answer, price, timestamp, method (`link`/`phone`), and who recorded it.
   - **Hard rule:** Extra work cannot start without an explicit `yes`.
   - Unreachable customer: log each contact attempt; keep job flagged; do not perform extra work.
5. **Ready & Delivery:**
   - One-tap WhatsApp click-to-chat link (pre-filled text) or direct call action based on customer preference.
   - Record final amount and payment mode (`UPI`, `Cash`, or `Udhaar`), then mark `delivered`.

### B. Owner Dashboard
- 6 live database-backed summary cards (each opens its filtered list):
  1. Ongoing work today
  2. Late jobs today (`ready` > 15 mins after promised time)
  3. Ready for pickup
  4. Waiting for approval or part
  5. Pending payments
  6. Low stock

### C. Payments & Inventory
- **Payments:** Pending *udhaar* by customer, partial payments, and balance age.
- **Inventory:** Parts list with current quantity, low-stock threshold, stock used per job, and out-of-stock event logs.

### D. Monthly Report
- Jobs completed, late jobs and reasons, money collected by payment mode, *udhaar* outstanding, approvals/rejections, disputes, and out-of-stock events.
- CSV download.

---

## 3. Technical & Quality Deliverables
- **Stack:** Next.js (React) + FastAPI (`/docs`) + PostgreSQL on Supabase.
- **Security:** Browser talks only to FastAPI; `.env` holds `DATABASE_URL` and keys (never committed).
- **Database:** Related tables with PKs, FKs, and constraints (`users`, `customers`, `vehicles`, `jobs`, `extra_work`, `payments`, `parts`, `job_parts`, `status_history`) + clearly fictional sample data.
- **Validation & Tests:** Clear validation errors (`201`, `401`, `403`, `404`, `409`, `422`) and at least 5 automated tests (including customer isolation and extra-work approval guard).
- **UX:** Loading, empty, and error states; mobile-first for Advisor, Mechanic, and Customer; works on slow Chrome counter PC.
- **Documentation:** `README.md` with setup steps and environment variable names only.
