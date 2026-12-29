"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Package,
  PlusCircle,
  Wrench,
} from "lucide-react";
import { clearAuth, UserInfo } from "@/lib/api";

export function Navbar({ user }: { user: UserInfo | null }) {
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = () => {
    clearAuth();
    router.push("/login");
  };

  const homeHref =
    user?.role === "owner"
      ? "/owner"
      : user?.role === "advisor"
      ? "/advisor"
      : user?.role === "customer"
      ? "/customer"
      : user
      ? "/mechanic"
      : "/";

  const navLink = (href: string, label: string, Icon: React.ComponentType<{ className?: string }>) => {
    const active = pathname === href;
    return (
      <Link
        href={href}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${
          active
            ? "bg-red-600 text-white shadow-sm"
            : "text-neutral-300 hover:bg-neutral-800 hover:text-white"
        }`}
      >
        <Icon className="w-4 h-4" />
        {label}
      </Link>
    );
  };

  return (
    <header className="bg-neutral-950 text-white border-b border-neutral-800 shadow-sm print:hidden">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={homeHref} className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-red-600 text-white flex items-center justify-center shadow-sm group-hover:bg-red-400 transition">
              <Wrench className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <div className="font-bold text-base leading-tight tracking-tight text-white">
                Patil Auto Care
              </div>
              <div className="text-[11px] text-neutral-400 leading-none">Gangapur Rd, Nashik</div>
            </div>
          </Link>
          {user && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs bg-neutral-900 border border-neutral-700 text-neutral-200 px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              {user.name} • <span className="capitalize text-red-400">{user.role.replace("_", " ")}</span>
            </span>
          )}
        </div>

        {user && (
          <nav className="flex items-center gap-1.5 overflow-x-auto">
            {user.role === "owner" && (
              <>
                {navLink("/owner", "Dashboard", LayoutDashboard)}
                {navLink("/owner/inventory", "Inventory", Package)}
                {navLink("/owner/payments", "Udhaar", IndianRupee)}
                {navLink("/owner/accounting", "Accounting", BookOpen)}
                {navLink("/owner/reports", "Reports & Staff", BarChart3)}
              </>
            )}
            {user.role === "advisor" && (
              <>
                {navLink("/advisor", "Job Board", ClipboardList)}
                {navLink("/advisor/new", "New Job", PlusCircle)}
                {navLink("/advisor/bookings", "Bookings", CalendarCheck)}
                {navLink("/owner/payments", "Udhaar", IndianRupee)}
              </>
            )}
            {(user.role === "head_mechanic" || user.role === "mechanic") && (
              <>
                {navLink("/mechanic", "Workshop", Wrench)}
                {user.role === "head_mechanic" && navLink("/owner/inventory", "Parts Stock", Package)}
              </>
            )}
            {user.role === "customer" && (
              <>
                {navLink("/customer", "My Portal", LayoutDashboard)}
                {navLink("/book", "Book Service", CalendarCheck)}
              </>
            )}
            <button
              onClick={handleLogout}
              className="ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-neutral-900 border border-neutral-700 hover:bg-red-600 hover:border-red-600 text-neutral-200 transition"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
