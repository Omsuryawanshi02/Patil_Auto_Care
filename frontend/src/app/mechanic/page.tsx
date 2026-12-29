"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Wrench } from "lucide-react";
import { apiFetch, getStoredUser, JobSummary, UserInfo } from "@/lib/api";
import { Navbar } from "@/components/Navbar";
import { StatusBadges } from "@/components/StatusBadges";

export default function MechanicQueuePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadQueue = useCallback(async () => {
    try {
      const data = await apiFetch<JobSummary[]>("/api/jobs");
      setJobs(data.filter((j) => j.status !== "delivered"));
      setError("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load queue");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["head_mechanic", "mechanic", "owner"].includes(u.role)) {
      router.push("/");
      return;
    }
    setUser(u);
  }, [router]);

  useEffect(() => {
    if (!user) return;
    loadQueue();
    const timer = setInterval(loadQueue, 5000);
    return () => clearInterval(timer);
  }, [user, loadQueue]);

  return (
    <div className="min-h-screen bg-neutral-100">
      <Navbar user={user} />
      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
            Workshop &amp; Mechanic Dashboard
          </h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            4 Service Bays • Live bay &amp; job queue (updates every 5s)
          </p>
        </div>

        {/* 4 Service Bay Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((bay) => {
            const bayJob = jobs.find((j) => j.bay_number === bay && j.status !== "ready");
            return (
              <div
                key={bay}
                className={`bg-white p-4 rounded-2xl border border-neutral-200 border-t-4 shadow-sm ${
                  bayJob ? "border-t-blue-500" : "border-t-emerald-500"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">Bay {bay}</span>
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      bayJob ? "bg-blue-500 animate-pulse" : "bg-emerald-500"
                    }`}
                  />
                </div>
                {bayJob ? (
                  <div className="mt-2">
                    <Link
                      href={`/jobs/${bayJob.id}`}
                      className="font-extrabold text-sm text-neutral-900 hover:text-red-600"
                    >
                      {bayJob.registration_number}
                    </Link>
                    <div className="text-xs text-neutral-600 truncate">{bayJob.model}</div>
                    <div className="text-[11px] font-medium text-neutral-500 mt-1.5 bg-neutral-100 px-2 py-0.5 rounded inline-block">
                      {bayJob.assigned_mechanic_name || "Unassigned"}
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 text-xs font-bold text-emerald-700">Available</div>
                )}
              </div>
            );
          })}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}

        <section className="space-y-3">
          <h2 className="font-bold text-neutral-700 text-xs uppercase tracking-wider">
            Active Job Queue ({jobs.length})
          </h2>

          {loading ? (
            <div className="bg-white p-8 rounded-2xl border border-neutral-200 text-center text-neutral-500 text-sm">
              Loading queue...
            </div>
          ) : jobs.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-neutral-200 text-center text-neutral-500 text-sm">
              No active jobs in the workshop.
            </div>
          ) : (
            jobs.map((job) => (
              <div
                key={job.id}
                className="bg-white rounded-2xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-neutral-500">{job.job_number}</div>
                    <div className="text-base font-bold text-neutral-900 mt-0.5">
                      {job.registration_number} <span className="font-normal text-neutral-400">•</span> {job.model}{" "}
                      <span className="text-xs font-normal text-neutral-500">
                        ({job.kilometres.toLocaleString()} km)
                      </span>
                    </div>
                    <div className="text-xs text-neutral-600 mt-1">
                      {job.service_type} • {job.bay_number ? `Bay ${job.bay_number}` : "No Bay"} •{" "}
                      {job.assigned_mechanic_name || "Unassigned"}
                    </div>
                  </div>
                  <StatusBadges job={job} />
                </div>

                <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center justify-between text-xs">
                  <span className="text-neutral-600 font-medium">
                    Promised:{" "}
                    {new Date(job.promised_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                  <Link
                    href={`/jobs/${job.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    Manage Job
                  </Link>
                </div>
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
