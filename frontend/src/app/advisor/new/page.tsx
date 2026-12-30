"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Bike, CheckCircle2, ClipboardPlus, Search, User } from "lucide-react";
import { apiFetch, getStoredUser, JobDetail, UserInfo } from "@/lib/api";
import { Navbar } from "@/components/Navbar";

export default function NewJobCardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);

  const [registrationNumber, setRegistrationNumber] = useState("");
  const [lookupMsg, setLookupMsg] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [contactPreference, setContactPreference] = useState<"whatsapp" | "calls_only">("whatsapp");
  const [model, setModel] = useState("");
  const [kilometres, setKilometres] = useState("");
  const [serviceType, setServiceType] = useState("General Service");
  const [complaints, setComplaints] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [promisedAt, setPromisedAt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["advisor", "owner"].includes(u.role)) {
      router.push("/");
      return;
    }
    setUser(u);
    const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, "0");
    setPromisedAt(
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
    );
  }, [router]);

  const handleLookup = async () => {
    const cleaned = registrationNumber.trim().toUpperCase().replace(/\s+/g, "");
    if (cleaned.length < 4) return;
    setLookupMsg("");
    try {
      const res = await apiFetch<{
        found: boolean;
        vehicle?: { model: string; registration_number: string };
        customer?: { name: string; phone: string; contact_preference: "whatsapp" | "calls_only" };
      }>(`/api/vehicles/lookup?reg=${encodeURIComponent(cleaned)}`);
      if (res.found && res.vehicle && res.customer) {
        setCustomerName(res.customer.name);
        setPhone(res.customer.phone);
        setContactPreference(res.customer.contact_preference);
        setModel(res.vehicle.model);
        setLookupMsg("Returning vehicle found — details auto-filled.");
      } else {
        setLookupMsg("New vehicle — please enter details.");
      }
    } catch {
      // ignore lookup error
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const created = await apiFetch<JobDetail>("/api/jobs", {
        method: "POST",
        body: JSON.stringify({
          customer_name: customerName,
          phone,
          contact_preference: contactPreference,
          registration_number: registrationNumber,
          model,
          kilometres: Number(kilometres),
          service_type: serviceType,
          complaints,
          estimated_cost: Number(estimatedCost),
          promised_at: new Date(promisedAt).toISOString(),
        }),
      });
      router.push(`/jobs/${created.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create job card");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen workspace">
      <Navbar user={user} />
      <main className="max-w-2xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="page-banner flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#ff682c] text-black flex items-center justify-center shadow-sm">
              <ClipboardPlus className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-neutral-900">New Job Card</h1>
              <p className="text-xs text-neutral-500">Enter registration number to auto-fill returning bikes</p>
            </div>
          </div>
          <Link
            href="/advisor"
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 text-sm font-medium text-neutral-600 hover:text-neutral-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
              {error}
            </div>
          )}

          <div className="bg-neutral-50 p-4 rounded-xl border border-neutral-200 space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-neutral-600">
              Vehicle Registration Number *
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                required
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value.toUpperCase())}
                onBlur={handleLookup}
                placeholder="e.g. MH15XX0001"
                className="min-w-0 sm:flex-1 px-3.5 py-2.5 border border-neutral-300 rounded-xl text-sm font-bold text-neutral-900 uppercase bg-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleLookup}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-semibold transition"
              >
                <Search className="w-3.5 h-3.5" />
                Lookup
              </button>
            </div>
            {lookupMsg && (
              <p className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {lookupMsg}
              </p>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
              <User className="w-3.5 h-3.5" /> Customer Details
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-sm text-neutral-900 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Mobile (10 digits) *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9800000001"
                  className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-sm text-neutral-900 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-neutral-100">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
              <Bike className="w-3.5 h-3.5" /> Vehicle &amp; Service
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Bike Model *</label>
                <input
                  type="text"
                  required
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. Activa 6G"
                  className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-sm text-neutral-900 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Kilometres *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={kilometres}
                  onChange={(e) => setKilometres(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-sm text-neutral-900 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Service Type *</label>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-sm text-neutral-900 bg-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                >
                  <option value="General Service">General Service</option>
                  <option value="Oil Change">Oil Change</option>
                  <option value="Brake & Clutch">Brake &amp; Clutch</option>
                  <option value="Engine / Electrical">Engine / Electrical</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Contact Preference *</label>
                <select
                  value={contactPreference}
                  onChange={(e) => setContactPreference(e.target.value as "whatsapp" | "calls_only")}
                  className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-sm text-neutral-900 bg-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                >
                  <option value="whatsapp">WhatsApp</option>
                  <option value="calls_only">Calls Only</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">Customer Complaints *</label>
              <textarea
                required
                rows={2}
                value={complaints}
                onChange={(e) => setComplaints(e.target.value)}
                placeholder="Describe issues reported by customer..."
                className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-sm text-neutral-900 focus:ring-2 focus:ring-orange-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Estimated Cost (₹) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={estimatedCost}
                  onChange={(e) => setEstimatedCost(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-sm text-neutral-900 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Promised Ready Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={promisedAt}
                  onChange={(e) => setPromisedAt(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-sm text-neutral-900 focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 drive-button font-bold rounded-xl shadow-sm transition disabled:opacity-50"
          >
            {submitting ? "Creating Job Card..." : "Create Job Card"}
          </button>
        </form>
      </main>
    </div>
  );
}
