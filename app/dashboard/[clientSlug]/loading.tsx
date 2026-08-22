// app/dashboard/[clientSlug]/loading.tsx
import React from "react";
import { Bot } from "lucide-react";

export default function DashboardLoading() {
  return (
    <div className="flex h-[75vh] w-full flex-col items-center justify-center bg-transparent">
      <div className="flex flex-col items-center gap-3 p-8 rounded-3xl bg-white border border-slate-200/90 shadow-sm">
        <div className="relative flex items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-200 border-t-blue-500" />
          <Bot className="h-4 w-4 text-blue-500 absolute" />
        </div>
        <div className="text-center space-y-1">
          <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Loading Workspace
          </p>
          <p className="text-[11px] text-slate-400">
            Syncing real-time WhatsApp pipelines...
          </p>
        </div>
      </div>
    </div>
  );
}
