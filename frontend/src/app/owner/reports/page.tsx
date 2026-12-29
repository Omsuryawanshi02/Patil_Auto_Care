"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, Download, UserPlus, Users } from "lucide-react";
import { API_BASE, apiFetch, getStoredToken, getStoredUser, UserInfo } from "@/lib/api";
import { Navbar } from "@/components/Navbar";

interface MonthlyReport {
  month: string;
  jobs_completed: number;
  late_jobs_count: number;
  late_jobs: Array<{ job_number: string; registration_number: string; delay_minutes: number; reason: string }>;
  collected_by_mode: { upi: number; cash: number };
  udhaar_outstanding: number;
  extra_work_approvals: number;
  extra_work_rejections: number;
  disputes_count: number;
  out_of_stock_events: number;
}

export default function OwnerReportsAndStaffPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [month, setMonth] = useState("");
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [staff, setStaff] = useState<UserInfo[]>([]);

  const [newName, setNewName] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"advisor" | "head_mechanic" | "mechanic" | "owner">("mechanic");
  const [error, setError] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const [rep, st] = await Promise.all([
        apiFetch<MonthlyReport>(`/api/owner/reports/monthly?month=${month}`),
        apiFetch<UserInfo[]>("/api/staff"),
      ]);
      setReport(rep);
      setStaff(st);
      setError("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load report");
    }
  }, [month]);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || u.role !== "owner") {
      router.push("/");
      return;
    }
    setUser(u);
    setMonth(new Date().toISOString().slice(0, 7));
  }, [router]);

  useEffect(() => {
    if (user && month) loadAll();
  }, [user, month, loadAll]);

  const downloadCsv = async () => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/api/owner/reports/monthly/csv?month=${month}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `patil-auto-care-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const addStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await apiFetch("/api/staff", {
        method: "POST",
        body: JSON.stringify({
          name: newName,
          username: newUsername,
          password: newPassword,
          role: newRole,
        }),
      });
      setNewName("");
      setNewUsername("");
      setNewPassword("");
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to add staff");
    }
  };

  const toggleStaff = async (s: UserInfo) => {
    await apiFetch(`/api/staff/${s.id}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: !s.is_active }),
    });
    await loadAll();
  };

  return (
    <div className="min-h-screen bg-neutral-100">
      <Navbar user={user} />
      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-neutral-950 text-red-500 flex items-center justify-center shadow-sm">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
                Monthly Report &amp; Staff
              </h1>
              <p className="text-xs text-neutral-500">Workshop performance, collections, and team accounts</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="px-3 py-2 border border-neutral-300 rounded-xl text-sm bg-white font-medium"
            />
            <button
              onClick={downloadCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm transition"
            >
              <Download className="w-4 h-4" />
              CSV
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}

        {report && (
          <section className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm">
                <div className="text-xs font-medium text-neutral-500">Jobs Completed</div>
                <div className="text-2xl font-extrabold text-neutral-900 mt-1 tabular-nums">
                  {report.jobs_completed}
                </div>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm">
                <div className="text-xs font-medium text-neutral-500">Late Jobs (&gt;15m)</div>
                <div className="text-2xl font-extrabold text-red-600 mt-1 tabular-nums">
                  {report.late_jobs_count}
                </div>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm">
                <div className="text-xs font-medium text-neutral-500">UPI / Cash Collected</div>
                <div className="text-lg font-extrabold text-emerald-700 mt-1 tabular-nums">
                  ₹{report.collected_by_mode.upi} / ₹{report.collected_by_mode.cash}
                </div>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm">
                <div className="text-xs font-medium text-neutral-500">Udhaar Outstanding</div>
                <div className="text-2xl font-extrabold text-purple-700 mt-1 tabular-nums">
                  ₹{report.udhaar_outstanding}
                </div>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm">
                <div className="text-xs font-medium text-neutral-500">Approvals / Rejections</div>
                <div className="text-xl font-extrabold text-neutral-900 mt-1 tabular-nums">
                  {report.extra_work_approvals} / {report.extra_work_rejections}
                </div>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm">
                <div className="text-xs font-medium text-neutral-500">Disputes</div>
                <div className="text-2xl font-extrabold text-neutral-900 mt-1 tabular-nums">
                  {report.disputes_count}
                </div>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm">
                <div className="text-xs font-medium text-neutral-500">Out-of-Stock Events</div>
                <div className="text-2xl font-extrabold text-neutral-900 mt-1 tabular-nums">
                  {report.out_of_stock_events}
                </div>
              </div>
            </div>

            {report.late_jobs.length > 0 && (
              <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-5">
                <h2 className="font-bold text-sm text-neutral-900 mb-3">Late Jobs &amp; Reasons</h2>
                <div className="divide-y divide-neutral-100 text-sm">
                  {report.late_jobs.map((lj) => (
                    <div key={lj.job_number} className="py-2.5 flex flex-wrap justify-between gap-2">
                      <span className="font-semibold text-neutral-900">
                        {lj.job_number} ({lj.registration_number})
                      </span>
                      <span className="text-red-700 font-semibold">{lj.delay_minutes}m late</span>
                      <span className="text-neutral-600">{lj.reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        <section className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-neutral-700" />
            <h2 className="font-bold text-neutral-900">Staff Accounts</h2>
          </div>

          <form onSubmit={addStaff} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 border border-neutral-300 rounded-xl text-sm"
            />
            <input
              required
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="Username"
              className="px-3 py-2 border border-neutral-300 rounded-xl text-sm"
            />
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Password"
              className="px-3 py-2 border border-neutral-300 rounded-xl text-sm"
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as "advisor" | "head_mechanic" | "mechanic" | "owner")}
              className="px-3 py-2 border border-neutral-300 rounded-xl text-sm bg-white"
            >
              <option value="mechanic">Mechanic</option>
              <option value="head_mechanic">Head Mechanic</option>
              <option value="advisor">Service Advisor</option>
              <option value="owner">Owner</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-sm transition"
            >
              <UserPlus className="w-4 h-4" />
              Add Staff
            </button>
          </form>

          <div className="divide-y divide-neutral-100 text-sm">
            {staff.map((s) => (
              <div key={s.id} className="py-3 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-neutral-900">{s.name}</span>{" "}
                  <span className="text-xs text-neutral-500">
                    (@{s.username} • {s.role.replace("_", " ")})
                  </span>
                </div>
                <button
                  onClick={() => toggleStaff(s)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    s.is_active
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-neutral-100 text-neutral-600 border border-neutral-200"
                  }`}
                >
                  {s.is_active ? "Active" : "Inactive"}
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
