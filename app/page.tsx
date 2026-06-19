"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;

    if (!session) {
      router.push("/login");
    } else if (session.user.role === "SUPER_ADMIN") {
      router.push("/admin");
    } else if (session.user.clientSlug) {
      router.push(`/dashboard/${session.user.clientSlug}`);
    } else {
      router.push("/login");
    }
  }, [session, status, router]);

  return (
    <div className="flex-1 bg-slate-950 flex items-center justify-center text-white">
      <div className="text-center space-y-4">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500 mx-auto" />
        <p className="text-xs text-gray-500">
          Redirecting to your workspace...
        </p>
      </div>
    </div>
  );
}
