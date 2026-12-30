"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, IndianRupee } from "lucide-react";
import { apiFetch, getStoredUser, UserInfo } from "@/lib/api";
import { Navbar } from "@/components/Navbar";

interface UdhaarCustomer {
  customer_id: string;
  customer_name: string;
  phone: string;
  total_udhaar: number;
  total_settled: number;
  balance_due: number;
  oldest_unpaid_days: number;
  jobs: Array<{
    job_id: string;
    job_number: string;
    registration_number: string;
    udhaar_amount: number;
    settled_amount: number;
    balance_due: number;
    age_days: number;
  }>;
}

export default function UdhaarPaymentsPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [items, setItems] = useState<UdhaarCustomer[]>([]);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const loadUdhaar = useCallback(async () => {
    try {
      const data = await apiFetch<UdhaarCustomer[]>("/api/payments/udhaar");
      setItems(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load udhaar list");
    }
  }, []);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["owner", "advisor"].includes(u.role)) {
      router.push("/");
      return;
    }
    setUser(u);
    loadUdhaar();
  }, [router, loadUdhaar]);

  const settle = async (jobId: string, amount: number, mode: "upi" | "cash") => {
    setError("");
    setMsg("");
    try {
      await apiFetch(`/api/payments/udhaar/${jobId}/settle`, {
        method: "POST",
        body: JSON.stringify({ mode, amount }),
      });
      setMsg(`Settled ₹${amount} via ${mode.toUpperCase()}`);
      await loadUdhaar();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Settlement failed");
    }
  };

  return (
    <div className="min-h-screen workspace">
      <Navbar user={user} />
      <main className="max-w-4xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="page-banner flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-sm">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">Pending Udhaar (Pay Later)</h1>
            <p className="text-xs text-neutral-500">Customer balances, age &amp; one-tap UPI/Cash settlement</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}
        {msg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {msg}
          </div>
        )}

        {items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-neutral-200 p-10 text-center text-neutral-500 text-sm shadow-sm">
            No pending udhaar balances!
          </div>
        ) : (
          <div className="space-y-3.5">
            {items.map((c) => (
              <div key={c.customer_id} className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-base text-neutral-900">{c.customer_name}</div>
                    <div className="text-xs text-neutral-600 flex items-center gap-2 mt-0.5">
                      <span>{c.phone}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 text-red-700 font-medium">
                        <Clock className="w-3 h-3" /> {c.oldest_unpaid_days} days old
                      </span>
                    </div>
                  </div>
                  <div className="text-right bg-red-50 px-3.5 py-2 rounded-xl border border-red-200">
                    <div className="text-[11px] font-semibold text-red-600 uppercase">Balance Due</div>
                    <div className="text-lg font-extrabold text-red-700 tabular-nums">₹{c.balance_due}</div>
                  </div>
                </div>

                <div className="divide-y divide-neutral-100 border-t border-neutral-100 pt-1">
                  {c.jobs.map((j) => (
                    <div key={j.job_id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <div>
                        <span className="font-bold text-neutral-900">{j.job_number}</span>{" "}
                        <span className="text-neutral-500">({j.registration_number})</span> •{" "}
                        <span className="font-semibold text-neutral-800 tabular-nums">Due: ₹{j.balance_due}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => settle(j.job_id, j.balance_due, "upi")}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition"
                        >
                          Settle UPI
                        </button>
                        <button
                          onClick={() => settle(j.job_id, j.balance_due, "cash")}
                          className="px-3 py-1.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-lg text-xs font-semibold transition"
                        >
                          Settle Cash
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
