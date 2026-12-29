"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Download, Plus, TrendingDown, TrendingUp } from "lucide-react";
import { API_BASE, apiFetch, getStoredToken, getStoredUser, UserInfo } from "@/lib/api";
import { Navbar } from "@/components/Navbar";

interface AccountingSummary {
  total_income: number;
  total_expense: number;
  net_profit: number;
  total_gst_collected: number;
  invoices_count: number;
}

interface LedgerRow {
  id: string;
  entry_type: "income" | "expense";
  category: string;
  amount: number;
  mode: string;
  description: string;
  entry_date: string;
}

export default function OwnerAccountingPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [summary, setSummary] = useState<AccountingSummary | null>(null);
  const [entries, setEntries] = useState<LedgerRow[]>([]);
  const [entryType, setEntryType] = useState<"expense" | "income">("expense");
  const [category, setCategory] = useState("parts_purchase");
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<"upi" | "cash" | "bank">("upi");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const [sum, led] = await Promise.all([
        apiFetch<AccountingSummary>("/api/accounting/summary"),
        apiFetch<LedgerRow[]>("/api/accounting/ledger"),
      ]);
      setSummary(sum);
      setEntries(led);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load accounting");
    }
  }, []);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || u.role !== "owner") {
      router.push("/");
      return;
    }
    setUser(u);
    loadAll();
  }, [router, loadAll]);

  const addEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await apiFetch("/api/accounting/ledger", {
        method: "POST",
        body: JSON.stringify({
          entry_type: entryType,
          category,
          amount: Number(amount),
          mode,
          description,
        }),
      });
      setAmount("");
      setDescription("");
      await loadAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to add entry");
    }
  };

  const downloadCsv = async () => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/api/accounting/ledger/csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "patil-auto-care-ledger.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-neutral-100">
      <Navbar user={user} />
      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-neutral-950 text-red-500 flex items-center justify-center shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">Full Accounting &amp; P&amp;L</h1>
              <p className="text-xs text-neutral-500">Income &amp; expense ledger, GST summary, and CSV export</p>
            </div>
          </div>
          <button
            onClick={downloadCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm"
          >
            <Download className="w-4 h-4" />
            Export Ledger CSV
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}

        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="bg-white p-4 rounded-2xl border border-neutral-200 border-t-4 border-t-emerald-500 shadow-sm">
              <div className="text-xs font-semibold text-neutral-500 flex items-center justify-between">
                Total Income <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-700 mt-1.5 tabular-nums">
                ₹{summary.total_income.toLocaleString()}
              </div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-neutral-200 border-t-4 border-t-red-500 shadow-sm">
              <div className="text-xs font-semibold text-neutral-500 flex items-center justify-between">
                Total Expenses <TrendingDown className="w-4 h-4 text-red-600" />
              </div>
              <div className="text-2xl font-extrabold text-red-600 mt-1.5 tabular-nums">
                ₹{summary.total_expense.toLocaleString()}
              </div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-neutral-200 border-t-4 border-t-blue-500 shadow-sm">
              <div className="text-xs font-semibold text-neutral-500">Net Profit / Loss</div>
              <div className="text-2xl font-extrabold text-neutral-900 mt-1.5 tabular-nums">
                ₹{summary.net_profit.toLocaleString()}
              </div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-neutral-200 border-t-4 border-t-red-500 shadow-sm">
              <div className="text-xs font-semibold text-neutral-500">GST Collected ({summary.invoices_count} inv)</div>
              <div className="text-2xl font-extrabold text-red-700 mt-1.5 tabular-nums">
                ₹{summary.total_gst_collected.toLocaleString()}
              </div>
            </div>
          </div>
        )}

        <form onSubmit={addEntry} className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-5 space-y-3">
          <h2 className="font-bold text-sm text-neutral-900">Record Expense or Income</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <select
              value={entryType}
              onChange={(e) => setEntryType(e.target.value as "expense" | "income")}
              className="px-3 py-2 border border-neutral-300 rounded-xl text-sm bg-white"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 border border-neutral-300 rounded-xl text-sm bg-white"
            >
              <option value="parts_purchase">Parts Purchase</option>
              <option value="salary">Staff Salary</option>
              <option value="rent_utilities">Rent &amp; Utilities</option>
              <option value="service_revenue">Service Revenue</option>
              <option value="other">Other</option>
            </select>
            <input
              type="number"
              required
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount (₹)"
              className="px-3 py-2 border border-neutral-300 rounded-xl text-sm"
            />
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as "upi" | "cash" | "bank")}
              className="px-3 py-2 border border-neutral-300 rounded-xl text-sm bg-white"
            >
              <option value="upi">UPI</option>
              <option value="cash">Cash</option>
              <option value="bank">Bank Transfer</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-3 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-sm"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>
          <input
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (e.g. Bought 20L engine oil from distributor)"
            className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-sm"
          />
        </form>

        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase text-neutral-600">
              <tr>
                <th className="p-4">Date</th>
                <th className="p-4">Type</th>
                <th className="p-4">Category</th>
                <th className="p-4">Mode</th>
                <th className="p-4">Description</th>
                <th className="p-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-neutral-500">
                    No ledger entries yet.
                  </td>
                </tr>
              ) : (
                entries.map((e) => (
                  <tr key={e.id} className="hover:bg-neutral-50/70">
                    <td className="p-4 text-xs text-neutral-500">{new Date(e.entry_date).toLocaleDateString()}</td>
                    <td className="p-4">
                      <span
                        className={`text-xs font-bold uppercase px-2 py-0.5 rounded-full ${
                          e.entry_type === "income"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {e.entry_type}
                      </span>
                    </td>
                    <td className="p-4 capitalize">{e.category.replace("_", " ")}</td>
                    <td className="p-4 uppercase text-xs font-semibold">{e.mode}</td>
                    <td className="p-4 text-neutral-700">{e.description}</td>
                    <td className="p-4 text-right font-bold tabular-nums">
                      {e.entry_type === "income" ? "+" : "-"}₹{e.amount}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
