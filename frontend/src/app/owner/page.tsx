"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  Wrench,
} from "lucide-react";
import { apiFetch, getStoredUser, JobSummary, PartItem, UserInfo } from "@/lib/api";
import { Navbar } from "@/components/Navbar";
import { StatusBadges } from "@/components/StatusBadges";

interface DashboardCounts {
  ongoing_today: number;
  late_today: number;
  ready_for_pickup: number;
  waiting_approval_or_part: number;
  pending_udhaar_amount: number;
  low_stock_count: number;
}

type DrillKey = "ongoing" | "late" | "ready" | "waiting" | "udhaar" | "low_stock";

export default function OwnerDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [counts, setCounts] = useState<DashboardCounts | null>(null);
  const [activeDrill, setActiveDrill] = useState<DrillKey>("ongoing");
  const [drillJobs, setDrillJobs] = useState<JobSummary[]>([]);
  const [lowStockParts, setLowStockParts] = useState<PartItem[]>([]);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      const data = await apiFetch<DashboardCounts>("/api/owner/dashboard");
      setCounts(data);
      setError("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    }
  }, []);

  const loadDrill = useCallback(
    async (key: DrillKey) => {
      setActiveDrill(key);
      if (key === "udhaar") {
        router.push("/owner/payments");
        return;
      }
      if (key === "low_stock") {
        const parts = await apiFetch<PartItem[]>("/api/parts?low_stock=true");
        setLowStockParts(parts);
        return;
      }
      const jobs = await apiFetch<JobSummary[]>(`/api/jobs?filter=${key}`);
      setDrillJobs(jobs);
    },
    [router]
  );

  useEffect(() => {
    const u = getStoredUser();
    if (!u || u.role !== "owner") {
      router.push("/");
      return;
    }
    setUser(u);
  }, [router]);

  useEffect(() => {
    if (!user) return;
    loadDashboard();
    loadDrill("ongoing");
    const timer = setInterval(loadDashboard, 5000);
    return () => clearInterval(timer);
  }, [user, loadDashboard, loadDrill]);

  const cards: Array<{
    key: DrillKey;
    label: string;
    value: string | number;
    accent: string;
    iconBg: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = counts
    ? [
        {
          key: "ongoing",
          label: "Ongoing Today",
          value: counts.ongoing_today,
          accent: "border-t-blue-500",
          iconBg: "bg-blue-50 text-blue-600",
          Icon: Wrench,
        },
        {
          key: "late",
          label: "Late (>15m)",
          value: counts.late_today,
          accent: "border-t-red-500",
          iconBg: "bg-red-50 text-red-600",
          Icon: Clock,
        },
        {
          key: "ready",
          label: "Ready Pickup",
          value: counts.ready_for_pickup,
          accent: "border-t-emerald-500",
          iconBg: "bg-emerald-50 text-emerald-600",
          Icon: CheckCircle2,
        },
        {
          key: "waiting",
          label: "Waiting Appr/Part",
          value: counts.waiting_approval_or_part,
          accent: "border-t-amber-500",
          iconBg: "bg-amber-50 text-amber-600",
          Icon: AlertTriangle,
        },
        {
          key: "udhaar",
          label: "Pending Udhaar",
          value: `₹${counts.pending_udhaar_amount.toLocaleString()}`,
          accent: "border-t-purple-500",
          iconBg: "bg-purple-50 text-purple-600",
          Icon: IndianRupee,
        },
        {
          key: "low_stock",
          label: "Low Stock",
          value: counts.low_stock_count,
          accent: "border-t-orange-500",
          iconBg: "bg-orange-50 text-orange-600",
          Icon: Package,
        },
      ]
    : [];

  return (
    <div className="min-h-screen workspace">
      <Navbar user={user} />
      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="page-banner flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">Owner Dashboard</h1>
            <p className="text-xs text-neutral-500 mt-0.5">
              Live database figures • Click any card to inspect details
            </p>
          </div>
          <Link
            href="/owner/reports"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-sm font-semibold shadow-sm transition"
          >
            <BarChart3 className="w-4 h-4 text-orange-400" />
            Monthly Report &amp; CSV
          </Link>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {cards.map((c) => {
            const Icon = c.Icon;
            const isSelected = activeDrill === c.key;
            return (
              <button
                key={c.key}
                onClick={() => loadDrill(c.key)}
                className={`bg-white p-4 rounded-2xl border border-neutral-200 border-t-4 ${c.accent} shadow-sm hover:shadow-md text-left transition ${
                  isSelected ? "ring-2 ring-neutral-900" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-500">{c.label}</span>
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${c.iconBg}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl font-extrabold text-neutral-900 mt-2 tabular-nums">{c.value}</div>
              </button>
            );
          })}
        </div>

        <section className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/70">
            <h2 className="font-bold text-neutral-900 capitalize">
              {activeDrill.replace("_", " ")} List
            </h2>
            <span className="text-xs font-medium text-neutral-500">
              {activeDrill === "low_stock" ? `${lowStockParts.length} parts` : `${drillJobs.length} jobs`}
            </span>
          </div>

          <div className="p-5">
            {activeDrill === "low_stock" ? (
              lowStockParts.length === 0 ? (
                <p className="text-sm text-neutral-500 text-center py-6">
                  All parts are above low-stock thresholds.
                </p>
              ) : (
                <div className="divide-y divide-neutral-100">
                  {lowStockParts.map((p) => (
                    <div key={p.id} className="py-3 flex justify-between items-center text-sm">
                      <div>
                        <span className="font-semibold text-neutral-900">{p.name}</span>{" "}
                        <span className="text-xs text-neutral-500">({p.sku})</span>
                      </div>
                      <div className="font-bold text-red-700 bg-red-50 px-2.5 py-1 rounded-full text-xs">
                        Qty: {p.quantity} (Min: {p.low_stock_threshold})
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : drillJobs.length === 0 ? (
              <p className="text-sm text-neutral-500 text-center py-6">No jobs in this category.</p>
            ) : (
              <div className="divide-y divide-neutral-100">
                {drillJobs.map((j) => (
                  <div
                    key={j.id}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-2 hover:bg-neutral-50/60 px-2 rounded-lg transition"
                  >
                    <div>
                      <Link href={`/jobs/${j.id}`} className="font-bold text-neutral-900 hover:text-red-700">
                        {j.job_number} — {j.registration_number} ({j.model})
                      </Link>
                      <div className="text-xs text-neutral-600 mt-0.5">
                        {j.customer_name} • Bay {j.bay_number || "-"} • Mech:{" "}
                        {j.assigned_mechanic_name || "Unassigned"}
                      </div>
                    </div>
                    <StatusBadges job={j} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
