"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Package, Plus } from "lucide-react";
import { apiFetch, getStoredUser, PartItem, UserInfo } from "@/lib/api";
import { Navbar } from "@/components/Navbar";

export default function InventoryPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [parts, setParts] = useState<PartItem[]>([]);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [qty, setQty] = useState("10");
  const [thresh, setThresh] = useState("5");
  const [price, setPrice] = useState("250");
  const [error, setError] = useState("");

  const loadParts = useCallback(async () => {
    try {
      const data = await apiFetch<PartItem[]>("/api/parts");
      setParts(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load parts");
    }
  }, []);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !["owner", "head_mechanic"].includes(u.role)) {
      router.push("/");
      return;
    }
    setUser(u);
    loadParts();
  }, [router, loadParts]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await apiFetch("/api/parts", {
        method: "POST",
        body: JSON.stringify({
          name,
          sku,
          quantity: Number(qty),
          low_stock_threshold: Number(thresh),
          unit_price: Number(price),
        }),
      });
      setName("");
      setSku("");
      await loadParts();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to add part");
    }
  };

  const adjustQty = async (part: PartItem, delta: number) => {
    const next = Math.max(0, part.quantity + delta);
    await apiFetch(`/api/parts/${part.id}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity: next }),
    });
    await loadParts();
  };

  return (
    <div className="min-h-screen bg-neutral-100">
      <Navbar user={user} />
      <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-neutral-950 text-red-500 flex items-center justify-center shadow-sm">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">Parts Inventory</h1>
            <p className="text-xs text-neutral-500">Real-time stock levels &amp; low-stock alerts</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
        )}

        {user?.role === "owner" && (
          <form onSubmit={handleAdd} className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-5 space-y-3">
            <h2 className="font-bold text-sm text-neutral-900">Add New Part</h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Part Name"
                className="col-span-2 px-3 py-2 border border-neutral-300 rounded-xl text-sm"
              />
              <input
                required
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="SKU"
                className="px-3 py-2 border border-neutral-300 rounded-xl text-sm"
              />
              <input
                type="number"
                required
                min={0}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                placeholder="Qty"
                className="px-3 py-2 border border-neutral-300 rounded-xl text-sm"
              />
              <input
                type="number"
                required
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Price (₹)"
                className="px-3 py-2 border border-neutral-300 rounded-xl text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="text-xs font-medium text-neutral-600">
                Low-stock alert at:
                <input
                  type="number"
                  min={0}
                  value={thresh}
                  onChange={(e) => setThresh(e.target.value)}
                  className="ml-2 w-16 px-2.5 py-1 border border-neutral-300 rounded-lg text-sm"
                />
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-sm transition"
              >
                <Plus className="w-4 h-4" />
                Add Part
              </button>
            </div>
          </form>
        )}

        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase text-neutral-600">
              <tr>
                <th className="p-4">Part</th>
                <th className="p-4">SKU</th>
                <th className="p-4">Price</th>
                <th className="p-4">Stock</th>
                <th className="p-4">Status</th>
                {user?.role === "owner" && <th className="p-4">Quick Restock</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {parts.map((p) => (
                <tr key={p.id} className="hover:bg-neutral-50/70 transition">
                  <td className="p-4 font-semibold text-neutral-900">{p.name}</td>
                  <td className="p-4 text-neutral-500 font-mono text-xs">{p.sku}</td>
                  <td className="p-4 tabular-nums">₹{p.unit_price}</td>
                  <td className="p-4 font-extrabold tabular-nums">{p.quantity}</td>
                  <td className="p-4">
                    {p.is_low_stock ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Low (≤{p.low_stock_threshold})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        OK
                      </span>
                    )}
                  </td>
                  {user?.role === "owner" && (
                    <td className="p-4 flex gap-1.5">
                      <button
                        onClick={() => adjustQty(p, 5)}
                        className="px-3 py-1 bg-neutral-950 hover:bg-neutral-800 text-white rounded-lg text-xs font-semibold"
                      >
                        +5
                      </button>
                      <button
                        onClick={() => adjustQty(p, -1)}
                        className="px-3 py-1 bg-neutral-200 hover:bg-neutral-300 text-neutral-800 rounded-lg text-xs font-semibold"
                      >
                        -1
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
