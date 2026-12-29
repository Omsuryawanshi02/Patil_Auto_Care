"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getStoredUser } from "@/lib/api";

export default function DashboardRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      router.replace("/");
      return;
    }
    if (user.role === "owner") router.replace("/owner");
    else if (user.role === "advisor") router.replace("/advisor");
    else router.replace("/mechanic");
  }, [router]);

  return (
    <main className="min-h-screen bg-neutral-100 flex items-center justify-center p-4 text-sm text-neutral-600">
      Redirecting to your role dashboard...
    </main>
  );
}
