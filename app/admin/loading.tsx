// app/admin/loading.tsx
import React from "react";
import { AdminClientsSkeleton } from "@/components/Skeleton";

export default function AdminLoading() {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <AdminClientsSkeleton count={6} />
    </div>
  );
}
