// app/dashboard/[clientSlug]/error.tsx
"use client";

import React, { useEffect } from "react";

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
    <div className="flex h-[80vh] w-full flex-col items-center justify-center bg-zinc-950 px-4 text-center">
      <div className="max-w-md space-y-4">
        <h2 className="text-sm font-bold text-red-500 uppercase tracking-wider">
          Something went wrong
        </h2>
        <p className="text-xs text-zinc-400">
          An error occurred while loading this dashboard section. Please check
          your connection and try again.
        </p>
        <button
          onClick={() => reset()}
          className="inline-flex items-center justify-center rounded-lg bg-zinc-150 hover:bg-zinc-200 px-4 py-2 text-xs font-bold text-zinc-950 transition-colors"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
