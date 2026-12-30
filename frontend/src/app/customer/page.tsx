"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, Bike, CalendarCheck, Plus } from "lucide-react";
import { apiFetch, getStoredUser, JobSummary, UserInfo } from "@/lib/api";
import { Navbar } from "@/components/Navbar";
import { StatusBadges } from "@/components/StatusBadges";
import { ChatWidget } from "@/components/ChatWidget";

interface PortalData {
  loyalty_points: number;
  jobs: JobSummary[];
  bookings: Array<{
    id: string;
    booking_code: string;
    registration_number: string;
    model: string;
    slot_at: string;
    status: string;
  }>;
}

export default function CustomerPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [data, setData] = useState<PortalData | null>(null);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || u.role !== "customer") {
      router.push("/");
      return;
    }
    setUser(u);
    apiFetch<PortalData>("/api/public/customer/portal")
      .then(setData)
      .catch((err) => {
        if (err?.status === 401) router.push("/login");
      });
  }, [router]);

  return (
    <div className="min-h-screen bg-neutral-100">
      <Navbar user={user} />
      <main className="max-w-4xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-neutral-900">Welcome, {user?.name}</h1>
            <p className="text-xs text-neutral-500">Your bikes, online bookings &amp; loyalty rewards</p>
          </div>
          <Link
            href="/book"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-sm shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Book New Service
          </Link>
        </div>

        <div className="bg-white rounded-2xl border border-neutral-200 border-t-4 border-t-red-500 p-5 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-neutral-500 uppercase">Loyalty Points Balance</div>
            <div className="text-3xl font-extrabold text-neutral-900 mt-1 tabular-nums">
              {data?.loyalty_points ?? 0} pts
            </div>
            <div className="text-xs text-neutral-500 mt-0.5">1 pt = ₹1 discount on future servicing</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
        </div>

        <section className="bg-white rounded-2xl border border-neutral-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 font-bold text-neutral-900">
            <Bike className="w-4 h-4 text-blue-600" />
            Your Service Jobs
          </div>
          {!data || data.jobs.length === 0 ? (
            <p className="text-sm text-neutral-500">No service jobs found for your account yet.</p>
          ) : (
            <div className="divide-y divide-neutral-100">
              {data.jobs.map((j) => (
                <div key={j.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Link href={`/track/${j.public_token}`} className="font-bold text-red-700 hover:underline">
                      {j.job_number} — {j.registration_number} ({j.model})
                    </Link>
                    <div className="text-xs text-neutral-500">{j.service_type}</div>
                  </div>
                  <StatusBadges job={j} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-neutral-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2 font-bold text-neutral-900">
            <CalendarCheck className="w-4 h-4 text-emerald-600" />
            Your Online Bookings
          </div>
          {!data || data.bookings.length === 0 ? (
            <p className="text-sm text-neutral-500">No online bookings yet.</p>
          ) : (
            <div className="divide-y divide-neutral-100">
              {data.bookings.map((b) => (
                <div key={b.id} className="py-2.5 flex justify-between text-sm">
                  <span>
                    <strong>{b.booking_code}</strong> • {b.registration_number} ({b.model})
                  </span>
                  <span className="text-xs uppercase font-bold text-neutral-600">{b.status}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
      <ChatWidget />
    </div>
  );
}
