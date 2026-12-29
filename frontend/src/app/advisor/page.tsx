"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bike,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  Plus,
  Search,
} from "lucide-react";
import { apiFetch, getStoredUser, JobSummary, UserInfo } from "@/lib/api";
import { Navbar } from "@/components/Navbar";
import { StatusBadges } from "@/components/StatusBadges";

export default function AdvisorBoardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [allJobs, setAllJobs] = useState<JobSummary[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"" | "waiting" | "ready" | "late">("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadJobs = useCallback(async () => {
    try {
      const data = await apiFetch<JobSummary[]>("/api/jobs");
      setAllJobs(data);
      setError("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load jobs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["advisor", "owner"].includes(u.role)) {
      router.push("/");
      return;
    }
    setUser(u);
  }, [router]);

  useEffect(() => {
    if (!user) return;
    loadJobs();
    const timer = setInterval(loadJobs, 5000);
    return () => clearInterval(timer);
  }, [user, loadJobs]);

  const activeCount = allJobs.filter((j) => j.status !== "delivered").length;
  const waitingApprovalCount = allJobs.filter((j) => j.waiting_for_approval).length;
  const readyCount = allJobs.filter((j) => j.status === "ready").length;
  const lateCount = allJobs.filter((j) => j.is_late && j.status !== "delivered").length;

  const jobs = allJobs.filter((j) => {
    if (filter === "waiting" && !(j.waiting_for_approval || j.waiting_for_part)) return false;
    if (filter === "ready" && j.status !== "ready") return false;
    if (filter === "late" && !(j.is_late && j.status !== "delivered")) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        j.registration_number.toLowerCase().includes(q) ||
        j.phone.includes(q) ||
        j.customer_name.toLowerCase().includes(q) ||
        j.job_number.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const buildWhatsAppReady = (j: JobSummary) => {
    const text = encodeURIComponent(
      `Hello ${j.customer_name}, your ${j.model} (${j.registration_number}) at Patil Auto Care (Job ${j.job_number}) is READY for pickup. Estimated amount: Rs.${j.estimated_cost}.`
    );
    return `https://wa.me/91${j.phone}?text=${text}`;
  };

  return (
    <div className="min-h-screen bg-neutral-100">
      <Navbar user={user} />
      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">Service Advisor Dashboard</h1>
            <p className="text-xs text-neutral-500 mt-0.5">
              Customer intake, approvals &amp; delivery • Updates every 5s
            </p>
          </div>
          <Link
            href="/advisor/new"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-sm shadow-sm transition"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            New Job Card
          </Link>
        </div>

        {/* Advisor KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <button
            onClick={() => setFilter("")}
            className={`bg-white p-4 rounded-2xl border border-neutral-200 border-t-4 border-t-blue-500 shadow-sm hover:shadow-md text-left transition ${
              filter === "" ? "ring-2 ring-red-400" : ""
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-500">Active Bikes</span>
              <Bike className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-extrabold text-neutral-900 mt-1.5 tabular-nums">{activeCount}</div>
          </button>
          <button
            onClick={() => setFilter("waiting")}
            className={`bg-white p-4 rounded-2xl border border-neutral-200 border-t-4 border-t-amber-500 shadow-sm hover:shadow-md text-left transition ${
              filter === "waiting" ? "ring-2 ring-neutral-900" : ""
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-500">Waiting Approval</span>
              <AlertTriangle className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-extrabold text-amber-700 mt-1.5 tabular-nums">{waitingApprovalCount}</div>
          </button>
          <button
            onClick={() => setFilter("ready")}
            className={`bg-white p-4 rounded-2xl border border-neutral-200 border-t-4 border-t-emerald-500 shadow-sm hover:shadow-md text-left transition ${
              filter === "ready" ? "ring-2 ring-red-400" : ""
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-500">Ready to Notify</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-700 mt-1.5 tabular-nums">{readyCount}</div>
          </button>
          <button
            onClick={() => setFilter("late")}
            className={`bg-white p-4 rounded-2xl border border-neutral-200 border-t-4 border-t-red-500 shadow-sm hover:shadow-md text-left transition ${
              filter === "late" ? "ring-2 ring-red-400" : ""
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-500">Late (&gt;15m)</span>
              <Clock className="w-4 h-4 text-red-600" />
            </div>
            <div className="text-2xl font-extrabold text-red-600 mt-1.5 tabular-nums">{lateCount}</div>
          </button>
        </div>

        <div className="bg-white p-3.5 rounded-2xl border border-neutral-200 shadow-sm space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by reg no (MH15...), phone, name, or job #"
              className="w-full pl-10 pr-3 py-2.5 border border-neutral-300 rounded-xl text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["", "All"],
                ["waiting", "Waiting Approval / Part"],
                ["ready", "Ready for Pickup"],
                ["late", "Late (>15m)"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                  filter === key
                    ? "bg-neutral-950 text-white border-neutral-950"
                    : "bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}

        {loading ? (
          <div className="bg-white p-8 rounded-2xl border border-neutral-200 text-center text-neutral-500 text-sm">
            Loading job board...
          </div>
        ) : jobs.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-neutral-200 text-center text-neutral-500 text-sm">
            No matching jobs found.
          </div>
        ) : (
          <div className="space-y-3">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="bg-white rounded-2xl border border-neutral-200 p-4 shadow-sm hover:shadow-md hover:border-red-400 transition"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link href={`/jobs/${job.id}`} className="text-xs font-bold text-neutral-600 hover:text-red-600 hover:underline">
                      {job.job_number}
                    </Link>
                    <div className="text-base font-bold text-neutral-900 mt-0.5">
                      {job.registration_number} <span className="font-normal text-neutral-400">•</span> {job.model}
                    </div>
                    <div className="text-xs text-neutral-600 mt-0.5">
                      {job.customer_name} • {job.phone} •{" "}
                      <span className="font-semibold text-neutral-700">
                        {job.contact_preference === "calls_only" ? "Calls Only" : "WhatsApp"}
                      </span>
                    </div>
                  </div>
                  <StatusBadges job={job} />
                </div>

                <div className="mt-3 pt-3 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
                  <div className="flex flex-wrap gap-2">
                    <span className="bg-neutral-100 px-2 py-1 rounded-md font-medium">
                      {job.bay_number ? `Bay ${job.bay_number}` : "No Bay"}
                    </span>
                    <span className="bg-neutral-100 px-2 py-1 rounded-md font-medium">
                      {job.assigned_mechanic_name || "Unassigned"}
                    </span>
                    <span className="bg-neutral-100 px-2 py-1 rounded-md font-medium">
                      Promised:{" "}
                      {new Date(job.promised_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <span className="bg-neutral-100 text-neutral-900 px-2 py-1 rounded-md font-bold tabular-nums">
                      Est: ₹{job.estimated_cost}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {job.status === "ready" && job.contact_preference === "whatsapp" && (
                      <a
                        href={buildWhatsAppReady(job)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                      </a>
                    )}
                    {job.status === "ready" && job.contact_preference === "calls_only" && (
                      <a
                        href={`tel:${job.phone}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        Call
                      </a>
                    )}
                    <Link
                      href={`/jobs/${job.id}`}
                      className="px-3.5 py-1.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-lg font-semibold transition"
                    >
                      Open
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
