"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarCheck, Check, X } from "lucide-react";
import { apiFetch, getStoredUser, JobDetail, UserInfo } from "@/lib/api";
import { Navbar } from "@/components/Navbar";

interface BookingItem {
  id: string;
  booking_code: string;
  customer_name: string;
  phone: string;
  registration_number: string;
  model: string;
  service_type: string;
  complaints: string;
  slot_at: string;
  status: string;
  job_id: string | null;
}

export default function AdvisorBookingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [error, setError] = useState("");

  const loadBookings = useCallback(async () => {
    try {
      const data = await apiFetch<BookingItem[]>("/api/bookings");
      setBookings(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load bookings");
    }
  }, []);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["advisor", "owner"].includes(u.role)) {
      router.push("/");
      return;
    }
    setUser(u);
    loadBookings();
  }, [router, loadBookings]);

  const setStatus = async (id: string, status: "confirmed" | "cancelled") => {
    await apiFetch(`/api/bookings/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    await loadBookings();
  };

  const convertToJob = async (id: string) => {
    const job = await apiFetch<JobDetail>(`/api/bookings/${id}/convert`, {
      method: "POST",
      body: JSON.stringify({ kilometres: 0, estimated_cost: 500 }),
    });
    router.push(`/jobs/${job.id}`);
  };

  return (
    <div className="min-h-screen bg-neutral-100">
      <Navbar user={user} />
      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shadow-sm">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">Online Bookings</h1>
            <p className="text-xs text-neutral-500">Confirm slots or convert arriving bikes into Job Cards in one tap</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}

        {bookings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-neutral-200 p-10 text-center text-neutral-500 text-sm">
            No online bookings yet.
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div key={b.id} className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-red-700">{b.booking_code}</div>
                    <div className="text-base font-bold text-neutral-900">
                      {b.registration_number} • {b.model}
                    </div>
                    <div className="text-xs text-neutral-600">
                      {b.customer_name} • {b.phone} • Slot: {new Date(b.slot_at).toLocaleString()}
                    </div>
                  </div>
                  <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-800 border border-neutral-300">
                    {b.status}
                  </span>
                </div>

                <p className="text-xs text-neutral-700 bg-neutral-50 p-2.5 rounded-lg">
                  <strong>{b.service_type}:</strong> {b.complaints}
                </p>

                {b.status !== "converted" && b.status !== "cancelled" && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {b.status === "pending" && (
                      <button
                        onClick={() => setStatus(b.id, "confirmed")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold"
                      >
                        <Check className="w-3.5 h-3.5" /> Confirm
                      </button>
                    )}
                    <button
                      onClick={() => convertToJob(b.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold"
                    >
                      Convert to Job Card <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setStatus(b.id, "cancelled")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-semibold"
                    >
                      <X className="w-3.5 h-3.5" /> Cancel
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
