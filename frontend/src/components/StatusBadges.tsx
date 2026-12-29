"use client";

import { AlertTriangle, Clock, Package } from "lucide-react";
import { JobSummary } from "@/lib/api";

export function StatusBadges({ job }: { job: JobSummary }) {
  const statusStyles: Record<string, { pill: string; dot: string }> = {
    received: {
      pill: "bg-neutral-100 text-neutral-800 border-neutral-300",
      dot: "bg-neutral-500",
    },
    in_progress: {
      pill: "bg-blue-50 text-blue-800 border-blue-200",
      dot: "bg-blue-600",
    },
    ready: {
      pill: "bg-emerald-50 text-emerald-800 border-emerald-200",
      dot: "bg-emerald-600",
    },
    delivered: {
      pill: "bg-neutral-100 text-neutral-600 border-neutral-200",
      dot: "bg-neutral-400",
    },
  };

  const st = statusStyles[job.status] || statusStyles.received;

  return (
    <div className="flex flex-wrap gap-1.5">
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border uppercase tracking-wide ${st.pill}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
        {job.status.replace("_", " ")}
      </span>
      {job.waiting_for_approval && (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          Waiting Approval
        </span>
      )}
      {job.waiting_for_part && (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-purple-50 text-purple-900 border border-purple-300">
          <Package className="w-3.5 h-3.5 text-purple-600" />
          Waiting Part
        </span>
      )}
      {job.is_late && job.status !== "delivered" && (
        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-300">
          <Clock className="w-3.5 h-3.5 text-red-600" />
          Late (&gt;15m)
        </span>
      )}
    </div>
  );
}
