"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, Award, Check, CheckCircle2, Clock, Package, Wrench, X } from "lucide-react";
import { apiFetch, ExtraWorkItem } from "@/lib/api";
import { ChatWidget } from "@/components/ChatWidget";

interface PublicJob {
  job_number: string;
  vehicle_model: string;
  registration_number: string;
  status: string;
  waiting_for_approval: boolean;
  waiting_for_part: boolean;
  waiting_part_reason: string | null;
  estimated_cost: string | number;
  final_amount: string | number | null;
  promised_at: string;
  loyalty_points: number;
  extra_work: ExtraWorkItem[];
}

const STEPS = [
  { key: "received", label: "Received" },
  { key: "in_progress", label: "In Progress" },
  { key: "ready", label: "Ready" },
  { key: "delivered", label: "Delivered" },
];

function CustomerTrackInner() {
  const params = useParams<{ token: string }>();
  const token = params?.token;
  const [job, setJob] = useState<PublicJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiFetch<PublicJob>(`/api/public/jobs/${token}`, {}, false);
      setJob(data);
      setError("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Job link not found");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadStatus();
    const timer = setInterval(loadStatus, 5000);
    return () => clearInterval(timer);
  }, [loadStatus]);

  const submitDecision = async (ewId: string, decision: "approved" | "rejected") => {
    setBusyId(ewId);
    try {
      await apiFetch(
        `/api/public/jobs/${token}/extra-work/${ewId}/decision`,
        {
          method: "POST",
          body: JSON.stringify({ decision }),
        },
        false
      );
      await loadStatus();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Could not record decision");
    } finally {
      setBusyId(null);
    }
  };

  const currentStepIdx = job ? Math.max(0, STEPS.findIndex((s) => s.key === job.status)) : 0;

  return (
    <main className="min-h-screen bg-gradient-to-b from-neutral-900 via-neutral-100 to-neutral-100 p-4 flex justify-center">
      <div className="w-full max-w-md space-y-4">
        <div className="bg-neutral-950 text-white rounded-2xl p-4 flex items-center justify-center gap-3 shadow-lg border border-neutral-800">
          <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-white">Patil Auto Care</h1>
            <p className="text-[11px] text-neutral-400">Gangapur Road, Nashik • Live Bike Status</p>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-neutral-500 text-sm shadow-sm">
            Loading your bike status...
          </div>
        ) : error || !job ? (
          <div className="bg-white rounded-2xl p-8 text-center text-red-600 text-sm shadow-sm">
            {error || "Invalid or expired status link."}
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-500">{job.job_number}</span>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                    <Award className="w-3.5 h-3.5" /> {job.loyalty_points} pts
                  </span>
                  <span className="text-xs font-bold uppercase px-3 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                    {job.status.replace("_", " ")}
                  </span>
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-extrabold text-neutral-900">{job.vehicle_model}</h2>
                <p className="text-sm font-semibold text-neutral-500">{job.registration_number}</p>
              </div>

              {/* 4-Step Progress Bar */}
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {STEPS.map((step, idx) => {
                  const done = idx <= currentStepIdx;
                  return (
                    <div key={step.key} className="text-center">
                      <div
                        className={`h-1.5 rounded-full mb-1.5 ${
                          done ? "bg-emerald-500" : "bg-neutral-200"
                        }`}
                      />
                      <span
                        className={`text-[10px] font-semibold ${
                          done ? "text-neutral-900" : "text-neutral-400"
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {job.waiting_for_approval && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Action needed: Please approve or reject the extra work below. Work will not start without your
                    approval.
                  </span>
                </div>
              )}

              {job.waiting_for_part && (
                <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-300 text-purple-900 text-xs flex items-start gap-2">
                  <Package className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Waiting for Part:</strong> {job.waiting_part_reason || "Required part is being arranged."}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-neutral-100 text-sm">
                <div className="bg-neutral-50 p-3 rounded-xl">
                  <div className="text-[11px] text-neutral-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Promised Time
                  </div>
                  <div className="font-bold text-neutral-900 mt-0.5">
                    {new Date(job.promised_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
                <div className="bg-neutral-50 p-3 rounded-xl">
                  <div className="text-[11px] text-neutral-500">
                    {job.final_amount ? "Final Amount" : "Base Estimate"}
                  </div>
                  <div className="font-bold text-neutral-900 mt-0.5 tabular-nums">
                    ₹{job.final_amount ?? job.estimated_cost}
                  </div>
                </div>
              </div>
            </div>

            {job.extra_work.length > 0 && (
              <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3 shadow-sm">
                <h3 className="font-bold text-neutral-900 text-sm">Extra Work Estimates</h3>
                {job.extra_work.map((ew) => (
                  <div key={ew.id} className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50/50 space-y-2.5">
                    <div className="flex justify-between items-start gap-2">
                      <div className="text-sm font-semibold text-neutral-900">{ew.description}</div>
                      <div className="font-extrabold text-neutral-900 whitespace-nowrap tabular-nums">
                        ₹{ew.estimated_price}
                      </div>
                    </div>

                    {ew.approval_status === "pending" ? (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          disabled={busyId === ew.id}
                          onClick={() => submitDecision(ew.id, "approved")}
                          className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          <Check className="w-4 h-4" />
                          Approve
                        </button>
                        <button
                          disabled={busyId === ew.id}
                          onClick={() => submitDecision(ew.id, "rejected")}
                          className="py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-bold rounded-xl inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          <X className="w-4 h-4" />
                          Reject
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1 text-xs font-bold uppercase text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {ew.approval_status} ({ew.approval_method?.replace("_", " ")})
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <p className="text-center text-xs text-neutral-500">
              Updates automatically every 5 seconds.
            </p>
          </>
        )}
      </div>
      <ChatWidget publicToken={token} />
    </main>
  );
}

export default function CustomerTrackPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-neutral-500 text-sm">Loading bike status...</div>}>
      <CustomerTrackInner />
    </Suspense>
  );
}
