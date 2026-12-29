"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Copy, Printer } from "lucide-react";
import { apiFetch, getStoredUser, JobDetail, PartItem, UserInfo } from "@/lib/api";
import { Navbar } from "@/components/Navbar";
import { StatusBadges } from "@/components/StatusBadges";

function JobDetailInner() {
  const params = useParams<{ id: string }>();
  const jobId = params?.id;
  const router = useRouter();

  const [user, setUser] = useState<UserInfo | null>(null);
  const [job, setJob] = useState<JobDetail | null>(null);
  const [staff, setStaff] = useState<UserInfo[]>([]);
  const [parts, setParts] = useState<PartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMsg, setActionMsg] = useState("");

  // Mechanic assignment & status
  const [mechId, setMechId] = useState("");
  const [bayNum, setBayNum] = useState("1");
  const [estCost, setEstCost] = useState("");
  const [newStatus, setNewStatus] = useState("in_progress");
  const [waitPart, setWaitPart] = useState(false);
  const [waitPartReason, setWaitPartReason] = useState("");

  // Extra work form
  const [ewDesc, setEwDesc] = useState("");
  const [ewPrice, setEwPrice] = useState("");

  // Part usage form
  const [selectedPartId, setSelectedPartId] = useState("");
  const [partQty, setPartQty] = useState("1");

  // Contact attempt form
  const [attemptOutcome, setAttemptOutcome] = useState("no_answer");
  const [attemptNote, setAttemptNote] = useState("");

  // Delivery / billing form
  const [finalAmount, setFinalAmount] = useState("");
  const [payMode, setPayMode] = useState<"upi" | "cash" | "udhaar">("upi");
  const [loyaltyPts, setLoyaltyPts] = useState(0);
  const [redeemPts, setRedeemPts] = useState("0");

  const loadData = useCallback(async () => {
    if (!jobId) return;
    try {
      const data = await apiFetch<JobDetail>(`/api/jobs/${jobId}`);
      setJob(data);
      setMechId((prev) => prev || data.assigned_mechanic_id || "");
      setBayNum((prev) => prev || String(data.bay_number || 1));
      setEstCost((prev) => prev || String(data.estimated_cost));
      setNewStatus(data.status);
      setWaitPart(data.waiting_for_part);
      setWaitPartReason(data.waiting_part_reason || "");
      setFinalAmount((prev) => prev || String(data.estimated_cost));
      apiFetch<{ points_balance: number }>(`/api/loyalty/customer?phone=${data.phone}`)
        .then((l) => setLoyaltyPts(l.points_balance))
        .catch(() => {});
      setError("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load job");
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    const u = getStoredUser();
    if (!u) {
      router.push("/");
      return;
    }
    setUser(u);

    if (["owner", "head_mechanic"].includes(u.role)) {
      apiFetch<UserInfo[]>("/api/staff").then(setStaff).catch(() => {});
      apiFetch<PartItem[]>("/api/parts")
        .then((p) => {
          setParts(p);
          if (p.length > 0) setSelectedPartId(p[0].id);
        })
        .catch(() => {});
    }
  }, [router]);

  useEffect(() => {
    if (!user) return;
    loadData();
    const timer = setInterval(loadData, 5000);
    return () => clearInterval(timer);
  }, [user, loadData]);

  const runAction = async (fn: () => Promise<unknown>, successText: string) => {
    setActionMsg("");
    setError("");
    try {
      await fn();
      setActionMsg(successText);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Action failed");
    }
  };

  const canMech = user && ["head_mechanic", "owner"].includes(user.role);
  const canAdv = user && ["advisor", "owner"].includes(user.role);

  const publicLink =
    typeof window !== "undefined" && job
      ? `${window.location.origin}/track/${job.public_token}`
      : "";

  return (
    <div className="min-h-screen bg-neutral-100">
      <Navbar user={user} />
      <main className="max-w-4xl mx-auto p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <Link
            href={user?.role === "head_mechanic" || user?.role === "mechanic" ? "/mechanic" : "/advisor"}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-neutral-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
          <div className="flex gap-2">
            {publicLink && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(publicLink);
                  setActionMsg("Customer tracking link copied!");
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-neutral-300 rounded-xl text-xs font-semibold text-neutral-700 hover:bg-neutral-50 shadow-sm"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Customer Link
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-neutral-950 hover:bg-neutral-800 text-white rounded-xl text-xs font-semibold shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Job Card
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}
        {actionMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            {actionMsg}
          </div>
        )}

        {loading || !job ? (
          <div className="bg-white p-8 rounded-xl border border-neutral-200 text-center text-neutral-500 text-sm">
            {loading ? "Loading job details..." : "Job not found."}
          </div>
        ) : (
          <>
            {/* Job Header */}
            <section className="bg-white rounded-xl border border-neutral-200 p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-neutral-500">
                    {job.job_number} • Created {new Date(job.created_at).toLocaleString()}
                  </div>
                  <h1 className="text-xl font-bold text-neutral-900 mt-0.5">
                    {job.registration_number} — {job.model}
                  </h1>
                  <p className="text-sm text-neutral-700">
                    {job.customer_name} • {job.phone} ({job.contact_preference === "calls_only" ? "Calls Only" : "WhatsApp"})
                  </p>
                </div>
                <StatusBadges job={job} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-neutral-100 text-xs">
                <div>
                  <span className="text-neutral-500 block">Service Type</span>
                  <span className="font-semibold text-neutral-900">{job.service_type}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block">Kilometres</span>
                  <span className="font-semibold text-neutral-900">{job.kilometres.toLocaleString()} km</span>
                </div>
                <div>
                  <span className="text-neutral-500 block">Est. Cost</span>
                  <span className="font-semibold text-neutral-900">₹{job.estimated_cost}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block">Promised</span>
                  <span className="font-semibold text-neutral-900">
                    {new Date(job.promised_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>

              <div className="bg-neutral-50 p-3 rounded-lg text-sm text-neutral-800">
                <strong className="text-xs uppercase text-neutral-500 block mb-0.5">Complaints</strong>
                {job.complaints}
              </div>

              {job.status === "ready" && canAdv && (
                <div className="flex flex-wrap gap-2 pt-2 print:hidden">
                  {job.whatsapp_ready_url ? (
                    <a
                      href={job.whatsapp_ready_url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold"
                    >
                      Send WhatsApp Ready Message
                    </a>
                  ) : (
                    <a
                      href={`tel:${job.phone}`}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold"
                    >
                      Call Customer (Calls Only)
                    </a>
                  )}
                </div>
              )}
            </section>

            {/* Mechanic Assignment & Status */}
            {canMech && job.status !== "delivered" && (
              <section className="bg-white rounded-xl border border-neutral-200 p-5 space-y-4 print:hidden">
                <h2 className="font-bold text-neutral-900">Workshop Controls (Head Mechanic)</h2>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select
                    value={mechId}
                    onChange={(e) => setMechId(e.target.value)}
                    className="px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">Select Mechanic</option>
                    {staff
                      .filter((s) => s.role === "mechanic" || s.role === "head_mechanic")
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                  </select>
                  <select
                    value={bayNum}
                    onChange={(e) => setBayNum(e.target.value)}
                    className="px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white"
                  >
                    {[1, 2, 3, 4].map((b) => (
                      <option key={b} value={b}>
                        Bay {b}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={estCost}
                    onChange={(e) => setEstCost(e.target.value)}
                    placeholder="Est. Cost"
                    className="px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                  <button
                    type="button"
                    disabled={!mechId}
                    onClick={() =>
                      runAction(
                        () =>
                          apiFetch(`/api/jobs/${job.id}/assign`, {
                            method: "PATCH",
                            body: JSON.stringify({
                              assigned_mechanic_id: mechId,
                              bay_number: Number(bayNum),
                              estimated_cost: Number(estCost),
                            }),
                          }),
                        "Assigned mechanic & bay"
                      )
                    }
                    className="px-3 py-2 bg-neutral-900 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
                  >
                    Save Assignment
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-neutral-100">
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white"
                  >
                    <option value="received">Received</option>
                    <option value="in_progress">In Progress</option>
                    <option value="ready">Ready for Pickup</option>
                  </select>
                  <label className="flex items-center gap-2 text-sm text-neutral-700">
                    <input
                      type="checkbox"
                      checked={waitPart}
                      onChange={(e) => setWaitPart(e.target.checked)}
                    />
                    Waiting for part
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        () =>
                          apiFetch(`/api/jobs/${job.id}/status`, {
                            method: "PATCH",
                            body: JSON.stringify({
                              status: newStatus,
                              waiting_for_part: waitPart,
                              waiting_part_reason: waitPart ? waitPartReason : null,
                            }),
                          }),
                        "Job status updated"
                      )
                    }
                    className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold"
                  >
                    Update Status
                  </button>
                </div>
                {waitPart && (
                  <input
                    type="text"
                    value={waitPartReason}
                    onChange={(e) => setWaitPartReason(e.target.value)}
                    placeholder="Part out-of-stock reason..."
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                )}
              </section>
            )}

            {/* Extra Work & Approvals */}
            <section className="bg-white rounded-xl border border-neutral-200 p-5 space-y-4">
              <h2 className="font-bold text-neutral-900">Extra Work &amp; Customer Approvals</h2>

              {job.extra_work.length === 0 ? (
                <p className="text-sm text-neutral-500">No extra work items added.</p>
              ) : (
                <div className="space-y-2">
                  {job.extra_work.map((ew) => (
                    <div key={ew.id} className="p-3 rounded-lg border border-neutral-200 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-neutral-900">
                          {ew.description} — ₹{ew.estimated_price}
                        </div>
                        <div className="text-xs text-neutral-500">
                          Status: <strong className="uppercase">{ew.approval_status}</strong>
                          {ew.approval_method ? ` via ${ew.approval_method.replace("_", " ")}` : ""}
                          {ew.recorded_by_name ? ` (by ${ew.recorded_by_name})` : ""}
                          {ew.work_started ? " • WORK STARTED" : ""}
                        </div>
                      </div>
                      <div className="flex gap-2 print:hidden">
                        {canAdv && ew.approval_status === "pending" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                runAction(
                                  () =>
                                    apiFetch(`/api/extra-work/${ew.id}/decision`, {
                                      method: "POST",
                                      body: JSON.stringify({ decision: "approved", method: "phone" }),
                                    }),
                                  "Recorded phone approval"
                                )
                              }
                              className="px-2.5 py-1 bg-emerald-600 text-white rounded text-xs font-semibold"
                            >
                              Phone Yes
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                runAction(
                                  () =>
                                    apiFetch(`/api/extra-work/${ew.id}/decision`, {
                                      method: "POST",
                                      body: JSON.stringify({ decision: "rejected", method: "phone" }),
                                    }),
                                  "Recorded phone rejection"
                                )
                              }
                              className="px-2.5 py-1 bg-red-600 text-white rounded text-xs font-semibold"
                            >
                              Phone No
                            </button>
                          </>
                        )}
                        {canMech && !ew.work_started && (
                          <button
                            type="button"
                            onClick={() =>
                              runAction(
                                () => apiFetch(`/api/extra-work/${ew.id}/start`, { method: "PATCH" }),
                                "Extra work started"
                              )
                            }
                            className="px-2.5 py-1 bg-neutral-900 text-white rounded text-xs font-semibold"
                          >
                            Start Work
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {canMech && job.status !== "delivered" && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-neutral-100 print:hidden">
                  <input
                    type="text"
                    value={ewDesc}
                    onChange={(e) => setEwDesc(e.target.value)}
                    placeholder="Extra work description"
                    className="flex-1 min-w-[200px] px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                  <input
                    type="number"
                    value={ewPrice}
                    onChange={(e) => setEwPrice(e.target.value)}
                    placeholder="Price (₹)"
                    className="w-28 px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        () =>
                          apiFetch(`/api/jobs/${job.id}/extra-work`, {
                            method: "POST",
                            body: JSON.stringify({ description: ewDesc, estimated_price: Number(ewPrice) }),
                          }),
                        "Added extra work (waiting for approval)"
                      ).then(() => {
                        setEwDesc("");
                        setEwPrice("");
                      })
                    }
                    className="px-3 py-2 bg-red-600 text-white font-semibold rounded-lg text-sm"
                  >
                    + Add Extra Work
                  </button>
                </div>
              )}
            </section>

            {/* Parts Used */}
            <section className="bg-white rounded-xl border border-neutral-200 p-5 space-y-3">
              <h2 className="font-bold text-neutral-900">Parts Used</h2>
              {job.job_parts.length === 0 ? (
                <p className="text-sm text-neutral-500">No parts logged yet.</p>
              ) : (
                <ul className="text-sm space-y-1">
                  {job.job_parts.map((jp) => (
                    <li key={jp.id} className="flex justify-between">
                      <span>
                        {jp.part_name} × {jp.quantity_used}
                        {jp.out_of_stock_event && (
                          <span className="ml-2 text-xs text-red-700 font-semibold">(OUT OF STOCK)</span>
                        )}
                      </span>
                      <span className="text-xs text-neutral-500">{jp.note}</span>
                    </li>
                  ))}
                </ul>
              )}
              {canMech && parts.length > 0 && job.status !== "delivered" && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-neutral-100 print:hidden">
                  <select
                    value={selectedPartId}
                    onChange={(e) => setSelectedPartId(e.target.value)}
                    className="flex-1 px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white"
                  >
                    {parts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Stock: {p.quantity})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={partQty}
                    onChange={(e) => setPartQty(e.target.value)}
                    className="w-20 px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        () =>
                          apiFetch(`/api/jobs/${job.id}/parts`, {
                            method: "POST",
                            body: JSON.stringify({ part_id: selectedPartId, quantity_used: Number(partQty) }),
                          }),
                        "Part logged"
                      )
                    }
                    className="px-3 py-2 bg-neutral-900 text-white rounded-lg text-sm font-semibold"
                  >
                    Use / Request Part
                  </button>
                </div>
              )}
            </section>

            {/* Advisor: Contact Attempts & Billing */}
            {canAdv && (
              <section className="bg-white rounded-xl border border-neutral-200 p-5 space-y-4 print:hidden">
                <h2 className="font-bold text-neutral-900">Contact Attempts &amp; Billing</h2>

                <div className="flex flex-wrap gap-2">
                  <select
                    value={attemptOutcome}
                    onChange={(e) => setAttemptOutcome(e.target.value)}
                    className="px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white"
                  >
                    <option value="no_answer">No Answer</option>
                    <option value="busy">Busy</option>
                    <option value="switched_off">Switched Off</option>
                    <option value="reached">Reached</option>
                  </select>
                  <input
                    type="text"
                    value={attemptNote}
                    onChange={(e) => setAttemptNote(e.target.value)}
                    placeholder="Call note..."
                    className="flex-1 px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        () =>
                          apiFetch(`/api/jobs/${job.id}/contact-attempts`, {
                            method: "POST",
                            body: JSON.stringify({ outcome: attemptOutcome, note: attemptNote }),
                          }),
                        "Contact attempt logged"
                      ).then(() => setAttemptNote(""))
                    }
                    className="px-3 py-2 bg-neutral-800 text-white rounded-lg text-sm font-semibold"
                  >
                    Log Call Attempt
                  </button>
                </div>

                {job.status !== "delivered" ? (
                  <div className="pt-3 border-t border-neutral-100 space-y-2">
                    <div className="text-xs text-red-800 bg-red-50 px-3 py-1.5 rounded-lg inline-block font-semibold">
                      Customer Loyalty Balance: {loyaltyPts} pts (1 pt = ₹1 discount)
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="number"
                        value={finalAmount}
                        onChange={(e) => setFinalAmount(e.target.value)}
                        placeholder="Final Amount (₹)"
                        className="w-36 px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                      />
                      <input
                        type="number"
                        min={0}
                        max={loyaltyPts}
                        value={redeemPts}
                        onChange={(e) => setRedeemPts(e.target.value)}
                        placeholder="Redeem pts"
                        title="Redeem Loyalty Points"
                        className="w-28 px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                      />
                      <select
                        value={payMode}
                        onChange={(e) => setPayMode(e.target.value as "upi" | "cash" | "udhaar")}
                        className="px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white"
                      >
                        <option value="upi">UPI</option>
                        <option value="cash">Cash</option>
                        <option value="udhaar">Udhaar (Pay Later)</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            () =>
                              apiFetch(`/api/jobs/${job.id}/deliver`, {
                                method: "POST",
                                body: JSON.stringify({
                                  final_amount: Number(finalAmount),
                                  redeem_points: Number(redeemPts) || 0,
                                  payments: [{ mode: payMode, amount: Number(finalAmount) }],
                                }),
                              }),
                            "Payment recorded and bike marked Delivered!"
                          )
                        }
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-bold"
                      >
                        Bill &amp; Mark Delivered
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-neutral-100">
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          () => apiFetch(`/api/accounting/invoices/${job.id}`, { method: "POST" }),
                          "GST Invoice generated!"
                        )
                      }
                      className="px-4 py-2 bg-neutral-950 text-white rounded-lg text-xs font-semibold"
                    >
                      Generate GST Invoice
                    </button>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default function JobDetailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-neutral-500 text-sm">Loading job...</div>}>
      <JobDetailInner />
    </Suspense>
  );
}
