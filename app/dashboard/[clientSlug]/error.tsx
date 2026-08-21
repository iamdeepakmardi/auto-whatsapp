// app/dashboard/[clientSlug]/error.tsx
"use client";

import React, { useEffect } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard error:", error);
  }, [error]);

  return (
    <div className="flex h-[75vh] w-full flex-col items-center justify-center bg-slate-50/50 dark:bg-[#09090b] px-4 text-center">
      <div className="max-w-md p-8 rounded-3xl bg-white dark:bg-zinc-900/80 border border-slate-200/90 dark:border-zinc-800/80 shadow-md space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 flex items-center justify-center mx-auto">
          <AlertCircle className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
            Workspace Connection Error
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            An issue occurred while loading this section. Please verify your
            connection or click below to retry.
          </p>
        </div>
        <button
          onClick={() => reset()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-500/20 transition-all cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Reload Section</span>
        </button>
      </div>
    </div>
  );
}
