"use client";

import { Dial } from "@/components/Dial";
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
    <main className="min-h-screen workshop-bg flex gap-4 items-center justify-center p-4 text-sm text-white">
      <Dial /> Opening your dashboard...
    </main>
  );
}
