# Phase 2: Customer Growth, Automation & Full Accounting

> **Goal:** Expand the core system with customer-facing self-service (Online Booking, Loyalty Points), AI-assisted support (AI Chatbot), and complete financial management (Full Accounting).  
> **Prerequisite:** Phase 1 core job workflow, payments, and inventory must be stable and in place.  
> **Reference:** [PRD.md](./PRD.md)

---

## 1. Features in Phase 2

### A. Online Booking (Main Feature — Customer)
- **Customer Booking Portal:**
  - Public/customer-accessible booking page to schedule service appointments online.
  - Captures: customer name, mobile, vehicle registration number, model, service type, preferred date/time slot, complaints, and contact preference (`WhatsApp` / `Calls only`).
- **Slot & Capacity Management:**
  - Respects operating hours (9:30 am – 7:30 pm, Tuesday–Sunday) and 4-bay capacity.
- **Advisor Conversion:**
  - Service Advisor views incoming online bookings and converts them into a Phase 1 Job Card in one tap upon arrival (or confirms/reschedules).

### B. Loyalty Points (Main Feature)
- **Points Ledger:**
  - Tracks points earned per completed/paid job and points redeemed as discounts on future visits.
- **Customer Visibility:**
  - Shown on the customer's "My Bike" / Loyalty view (current balance and recent earn/redeem history).
- **Advisor Billing Integration:**
  - Rekha can view a customer's available loyalty points during billing and apply a redemption discount before recording the final payment (`UPI`, `Cash`, or `Udhaar`).

### C. AI Chatbot (Feature Scope)
- **Assistant Interface:**
  - Integrated chat widget routed through the FastAPI backend (keeping API keys secure in `.env`).
- **Capabilities:**
  - Helps customers check service info, booking guidance, and job status FAQs without calling the counter.
  - Optionally assists staff with quick lookups (e.g., overdue jobs, low stock).

### D. Full Accounting (Feature Scope)
- **Income & Expense Ledger:**
  - Full transaction ledger covering service revenue, parts/vendor purchase expenses, and operational expenses (beyond basic *udhaar* and payment mode totals).
- **Invoicing & Tax (GST):**
  - Detailed itemized invoices and tax/GST summaries.
- **Financial Reports:**
  - Profit & Loss (P&L) summary, expense breakdowns, and exportable accounting reports (CSV).

---

## 2. Technical & Quality Deliverables
- **Database Extensions:** New tables/columns for `bookings`, `loyalty_transactions`, `expenses` / `ledger_entries`, and `invoices` linked cleanly via foreign keys to Phase 1 `customers` and `jobs`.
- **API & Validation:** New FastAPI endpoints documented in `/docs` with strict role-based access control (e.g., only Owner accesses Full Accounting; customers only see their own bookings/loyalty balance).
- **Tests:** Automated tests covering booking slot validation, loyalty point earn/redeem math, chatbot endpoint auth/guardrails, and accounting ledger accuracy.

---

## 3. Open Decisions Needed Before Building Phase 2
1. **Online Booking:** Max bookings per hour/slot and whether bookings auto-confirm or require Advisor approval.
2. **Loyalty Points:** Exact earn rate (e.g., points per ₹100 spent) and redemption value/minimums.
3. **AI Chatbot:** Customer-facing only or staff-facing too, and which LLM provider/key will be used.
4. **Full Accounting:** Whether GST invoicing, vendor bills, and staff salary tracking are all required.
