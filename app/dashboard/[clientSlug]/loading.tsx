// app/dashboard/[clientSlug]/loading.tsx
import React from "react";
import { DashboardOverviewSkeleton } from "@/components/Skeleton";

export default function DashboardLoading() {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <DashboardOverviewSkeleton />
    </div>
  );
}

