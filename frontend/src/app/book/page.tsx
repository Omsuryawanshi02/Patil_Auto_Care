"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarCheck, CheckCircle2, Wrench } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ChatWidget } from "@/components/ChatWidget";

interface BookingResult {
  booking_code: string;
  customer_name: string;
  registration_number: string;
  model: string;
  slot_at: string;
}

export default function OnlineBookingPage() {
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [contactPreference, setContactPreference] = useState<"whatsapp" | "calls_only">("whatsapp");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [model, setModel] = useState("");
  const [serviceType, setServiceType] = useState("General Service");
  const [complaints, setComplaints] = useState("");
  const [slotAt, setSlotAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<BookingResult | null>(null);

  useEffect(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    if (d.getDay() === 1) d.setDate(d.getDate() + 1); // avoid Monday
    d.setHours(11, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    setSlotAt(
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
    );
  }, []);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await apiFetch<BookingResult>(
        "/api/public/bookings",
        {
          method: "POST",
          body: JSON.stringify({
            customer_name: customerName,
            phone,
            contact_preference: contactPreference,
            registration_number: registrationNumber,
            model,
            service_type: serviceType,
            complaints,
            slot_at: new Date(slotAt).toISOString(),
          }),
        },
        false
      );
      setConfirmed(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not book slot");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-neutral-900 via-neutral-100 to-neutral-100 p-4 flex justify-center">
      <div className="w-full max-w-lg space-y-4">
        <div className="bg-neutral-950 text-white rounded-2xl p-4 flex items-center justify-between shadow-lg border border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-white">Patil Auto Care</h1>
              <p className="text-[11px] text-neutral-400">Online Service Booking • Tue–Sun, 9:30 AM–7:30 PM</p>
            </div>
          </div>
          <Link href="/login" className="text-xs text-red-400 hover:underline inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            Login
          </Link>
        </div>

        {confirmed ? (
          <div className="bg-white rounded-2xl border border-emerald-200 shadow-sm p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-neutral-900">Booking Confirmed!</h2>
              <p className="text-sm text-neutral-600 mt-1">
                Reference: <strong className="text-red-700">{confirmed.booking_code}</strong>
              </p>
            </div>
            <div className="bg-neutral-50 rounded-xl p-4 text-sm text-left space-y-1">
              <div>
                <strong>Customer:</strong> {confirmed.customer_name}
              </div>
              <div>
                <strong>Bike:</strong> {confirmed.model} ({confirmed.registration_number})
              </div>
              <div>
                <strong>Slot:</strong> {new Date(confirmed.slot_at).toLocaleString()}
              </div>
            </div>
            <button
              onClick={() => setConfirmed(null)}
              className="px-5 py-2.5 bg-neutral-950 text-white rounded-xl text-sm font-semibold"
            >
              Book Another Bike
            </button>
          </div>
        ) : (
          <form onSubmit={handleBook} className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center gap-2">
              <CalendarCheck className="w-5 h-5 text-red-600" />
              <h2 className="text-lg font-bold text-neutral-900">Book a Service Slot</h2>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Your Name *</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2.5 border border-neutral-300 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Mobile (10 digits) *</label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9800000001"
                  className="w-full px-3 py-2.5 border border-neutral-300 rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Registration Number *</label>
                <input
                  required
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value.toUpperCase())}
                  placeholder="MH15XX0001"
                  className="w-full px-3 py-2.5 border border-neutral-300 rounded-xl text-sm uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Bike Model *</label>
                <input
                  required
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="Activa 6G"
                  className="w-full px-3 py-2.5 border border-neutral-300 rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Service Type *</label>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="w-full px-3 py-2.5 border border-neutral-300 rounded-xl text-sm bg-white"
                >
                  <option value="General Service">General Service</option>
                  <option value="Oil Change">Oil Change</option>
                  <option value="Brake & Clutch">Brake &amp; Clutch</option>
                  <option value="Engine / Electrical">Engine / Electrical</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Preferred Slot *</label>
                <input
                  type="datetime-local"
                  required
                  value={slotAt}
                  onChange={(e) => setSlotAt(e.target.value)}
                  className="w-full px-3 py-2.5 border border-neutral-300 rounded-xl text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">Contact Preference *</label>
              <select
                value={contactPreference}
                onChange={(e) => setContactPreference(e.target.value as "whatsapp" | "calls_only")}
                className="w-full px-3 py-2.5 border border-neutral-300 rounded-xl text-sm bg-white"
              >
                <option value="whatsapp">WhatsApp</option>
                <option value="calls_only">Calls Only</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">Complaints / Notes *</label>
              <textarea
                required
                rows={2}
                value={complaints}
                onChange={(e) => setComplaints(e.target.value)}
                placeholder="Describe any issues..."
                className="w-full px-3 py-2.5 border border-neutral-300 rounded-xl text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-sm transition disabled:opacity-50"
            >
              {busy ? "Booking..." : "Confirm Online Booking"}
            </button>
          </form>
        )}
      </div>
      <ChatWidget />
    </main>
  );
}
