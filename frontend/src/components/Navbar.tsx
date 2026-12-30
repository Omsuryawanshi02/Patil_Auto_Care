"use client";

import { Dial } from "@/components/Dial";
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
        aria-current={active ? "page" : undefined}
        className={`inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition ${
          active
            ? "bg-[#ff682c] text-black shadow-sm"
            : "text-neutral-300 hover:bg-neutral-800 hover:text-white"
        }`}
      >
        <Icon className="w-4 h-4" />
        {label}
      </Link>
    );
  };

  return (
    <header className="workshop-nav bg-neutral-950 text-white border-b border-neutral-800 shadow-sm print:hidden">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={homeHref} className="flex items-center gap-2.5 group">
            <Dial />
            <div>
              <div className="font-black italic text-base leading-tight tracking-tight text-white">
                Patil Auto Care
              </div>
              <div className="text-[11px] text-neutral-400 leading-none">Gangapur Rd, Nashik</div>
            </div>
          </Link>
          {user && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs bg-neutral-900 border border-neutral-700 text-neutral-200 px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              {user.name} • <span className="capitalize text-orange-400">{user.role.replace("_", " ")}</span>
            </span>
          )}
        </div>

        {user && (
          <nav className="flex max-w-full flex-wrap items-center gap-1.5 py-1">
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
              aria-label="Logout"
              onClick={handleLogout}
              className="ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-neutral-900 border border-neutral-700 hover:bg-orange-800 hover:border-orange-800 text-neutral-200 transition"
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
