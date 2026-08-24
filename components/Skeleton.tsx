import React from "react";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  variant?: "pulse" | "shimmer";
}

/**
 * Base primitive Skeleton component
 */
export function Skeleton({
  className = "",
  variant = "shimmer",
  ...props
}: SkeletonProps) {
  const animationClass =
    variant === "shimmer" ? "skeleton-shimmer" : "animate-pulse bg-slate-200";

  return (
    <div className={`rounded-md ${animationClass} ${className}`} {...props} />
  );
}

/**
 * Dashboard Overview Skeleton Loader
 */
export function DashboardOverviewSkeleton() {
  return (
    <div className="space-y-8">
      {/* Top Banner / Sync Info Skeleton */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Skeleton className="w-10 h-10 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-64" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-24 rounded-lg" />
          <Skeleton className="h-8 w-28 rounded-lg" />
        </div>
      </div>

      {/* KPI Cards Grid Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="w-8 h-8 rounded-lg" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-7 w-20" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-16 rounded-full" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Volume Chart Skeleton */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-52" />
            </div>
            <Skeleton className="h-7 w-32 rounded-lg" />
          </div>
          {/* Chart Graphic Placeholder */}
          <div className="h-64 flex items-end justify-between gap-3 pt-6 px-2">
            {[40, 65, 30, 85, 55, 70, 90, 45, 60, 75, 50, 80].map((h, idx) => (
              <div
                key={idx}
                className="flex-1 flex flex-col items-center gap-2"
              >
                <Skeleton
                  className="w-full rounded-t-md"
                  style={{ height: `${h}%` }}
                />
                <Skeleton className="h-2.5 w-6" />
              </div>
            ))}
          </div>
        </div>

        {/* Lead Stage Funnel / Secondary Chart Skeleton */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-6">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-40" />
          </div>
          <div className="space-y-4 pt-2">
            {[85, 65, 45, 25].map((w, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex justify-between">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-3 w-8" />
                </div>
                <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                  <Skeleton
                    className="h-full rounded-full"
                    style={{ width: `${w}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-2.5 w-full" />
            <Skeleton className="h-2.5 w-4/5" />
          </div>
        </div>
      </div>

      {/* Recent Activity Table / Feed Skeleton */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-56" />
          </div>
          <Skeleton className="h-7 w-24 rounded-lg" />
        </div>
        <div className="divide-y divide-slate-100 pt-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="py-3.5 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="w-9 h-9 rounded-full" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Conversations Sidebar List Skeleton Loader
 */
export function ConversationListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="divide-y divide-slate-100">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="p-4 flex items-start gap-3">
          {/* Avatar Skeleton */}
          <Skeleton className="w-10 h-10 rounded-full shrink-0" />
          {/* Content Skeleton */}
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-2.5 w-12" />
            </div>
            <Skeleton className="h-3 w-full" />
            <div className="flex items-center gap-2 pt-1">
              <Skeleton className="h-4 w-14 rounded-full" />
              <Skeleton className="h-4 w-12 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * WhatsApp Chat Feed Message Thread Skeleton Loader
 */
export function ChatMessagesSkeleton() {
  return (
    <div className="p-5 space-y-5">
      {/* Inbound WhatsApp Message */}
      <div className="flex items-start gap-2.5 max-w-[78%]">
        <Skeleton className="w-7 h-7 rounded-full shrink-0 mt-1" />
        <div className="space-y-1.5">
          <div className="p-4 rounded-2xl rounded-tl-xs bg-white border border-slate-200/90 shadow-2xs space-y-2 min-w-50">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-3 w-56" />
            <Skeleton className="h-3 w-32" />
          </div>
          <Skeleton className="h-2 w-14 ml-1" />
        </div>
      </div>

      {/* Outbound AI Response */}
      <div className="flex items-start justify-end gap-2.5 ml-auto max-w-[78%]">
        <div className="space-y-1.5 flex flex-col items-end">
          <div className="p-4 rounded-2xl rounded-tr-xs bg-blue-50 border border-blue-100 shadow-2xs space-y-2 min-w-55">
            <div className="flex items-center gap-1.5 mb-1">
              <Skeleton className="h-3 w-16 rounded-full" />
            </div>
            <Skeleton className="h-3 w-52" />
            <Skeleton className="h-3 w-44" />
            <Skeleton className="h-3 w-60" />
          </div>
          <Skeleton className="h-2 w-14 mr-1" />
        </div>
        <Skeleton className="w-7 h-7 rounded-full shrink-0 mt-1" />
      </div>

      {/* Inbound Quick Followup */}
      <div className="flex items-start gap-2.5 max-w-[78%]">
        <Skeleton className="w-7 h-7 rounded-full shrink-0 mt-1" />
        <div className="space-y-1.5">
          <div className="p-3.5 rounded-2xl rounded-tl-xs bg-white border border-slate-200/90 shadow-2xs space-y-1.5 min-w-40">
            <Skeleton className="h-3 w-36" />
          </div>
          <Skeleton className="h-2 w-14 ml-1" />
        </div>
      </div>

      {/* Outbound Agent / AI Response with brochure card */}
      <div className="flex items-start justify-end gap-2.5 ml-auto max-w-[78%]">
        <div className="space-y-1.5 flex flex-col items-end">
          <div className="p-4 rounded-2xl rounded-tr-xs bg-blue-50 border border-blue-100 shadow-2xs space-y-3 min-w-60">
            <Skeleton className="h-3 w-48" />
            <div className="p-2.5 rounded-xl bg-white/80 border border-blue-100 flex items-center gap-3">
              <Skeleton className="w-10 h-10 rounded-lg shrink-0" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-2.5 w-16" />
              </div>
            </div>
          </div>
          <Skeleton className="h-2 w-14 mr-1" />
        </div>
        <Skeleton className="w-7 h-7 rounded-full shrink-0 mt-1" />
      </div>
    </div>
  );
}

/**
 * Leads CRM Data Table Skeleton Loader
 */
export function LeadsTableSkeleton({ rows = 7 }: { rows?: number }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
      {/* Table Header Row */}
      <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-200/80 grid grid-cols-12 gap-4 items-center">
        <div className="col-span-1 flex items-center">
          <Skeleton className="w-4 h-4 rounded" />
        </div>
        <div className="col-span-3">
          <Skeleton className="h-3 w-24" />
        </div>
        <div className="col-span-2">
          <Skeleton className="h-3 w-20" />
        </div>
        <div className="col-span-2">
          <Skeleton className="h-3 w-16" />
        </div>
        <div className="col-span-2">
          <Skeleton className="h-3 w-16" />
        </div>
        <div className="col-span-2 text-right flex justify-end">
          <Skeleton className="h-3 w-14" />
        </div>
      </div>

      {/* Table Body Rows */}
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="px-6 py-4 grid grid-cols-12 gap-4 items-center hover:bg-slate-50/50"
          >
            {/* Checkbox */}
            <div className="col-span-1 flex items-center">
              <Skeleton className="w-4 h-4 rounded" />
            </div>

            {/* Lead Name & Phone */}
            <div className="col-span-3 flex items-center gap-3">
              <Skeleton className="w-8 h-8 rounded-full shrink-0" />
              <div className="space-y-1.5 min-w-0">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-2.5 w-20" />
              </div>
            </div>

            {/* Pipeline Stage Badge */}
            <div className="col-span-2">
              <Skeleton className="h-5 w-24 rounded-full" />
            </div>

            {/* Source / Tag */}
            <div className="col-span-2">
              <Skeleton className="h-5 w-20 rounded-md" />
            </div>

            {/* Last Activity */}
            <div className="col-span-2 space-y-1">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-2.5 w-16" />
            </div>

            {/* Actions */}
            <div className="col-span-2 flex items-center justify-end gap-2">
              <Skeleton className="w-7 h-7 rounded-lg" />
              <Skeleton className="w-7 h-7 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Broadcast Campaigns History Skeleton Loader
 */
export function CampaignHistorySkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="divide-y divide-slate-100">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="py-4 flex items-center justify-between gap-4">
          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-4 w-20 rounded-full" />
            </div>
            <div className="flex items-center gap-4">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-24 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Knowledge Base / Real Estate Property Cards Grid Skeleton Loader
 */
export function KnowledgeBaseSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col"
        >
          {/* Card Media Banner */}
          <div className="relative h-44 w-full">
            <Skeleton className="w-full h-full rounded-none" />
            <div className="absolute top-3 left-3 flex gap-2">
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <div className="absolute bottom-3 right-3">
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          </div>

          {/* Card Body */}
          <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-4.5 w-4/5" />
              <Skeleton className="h-3 w-3/5" />
            </div>

            {/* Property Specs (Bed, Bath, Area) */}
            <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-slate-100">
              <div className="space-y-1">
                <Skeleton className="h-2.5 w-10" />
                <Skeleton className="h-3 w-14" />
              </div>
              <div className="space-y-1">
                <Skeleton className="h-2.5 w-10" />
                <Skeleton className="h-3 w-14" />
              </div>
              <div className="space-y-1">
                <Skeleton className="h-2.5 w-10" />
                <Skeleton className="h-3 w-14" />
              </div>
            </div>

            {/* Card Footer Actions */}
            <div className="flex items-center justify-between pt-1 gap-2">
              <Skeleton className="h-8 flex-1 rounded-xl" />
              <Skeleton className="w-8 h-8 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Meetings & Calendar List Skeleton Loader
 */
export function MeetingsListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
        >
          {/* Left: Date Box & Meeting Info */}
          <div className="flex items-center gap-4">
            {/* Calendar Date Block */}
            <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col items-center justify-center p-2 shrink-0">
              <Skeleton className="h-3 w-8 mb-1" />
              <Skeleton className="h-5 w-6" />
            </div>
            {/* Details */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-4 w-20 rounded-full" />
              </div>
              <div className="flex items-center gap-3">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-3 w-36" />
              </div>
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
            <Skeleton className="h-9 w-32 rounded-xl" />
            <Skeleton className="h-9 w-9 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Support Tickets List Skeleton Loader
 */
export function TicketsListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="space-y-2.5 flex-1 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4.5 w-48" />
              <Skeleton className="h-4.5 w-20 rounded-full" />
              <Skeleton className="h-4.5 w-16 rounded-full" />
            </div>
            <div className="flex items-center gap-4">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-40" />
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Skeleton className="h-8 w-24 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Support Ticket Detail Page Skeleton Loader
 */
export function TicketDetailSkeleton() {
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Breadcrumb & Actions Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Skeleton className="w-8 h-8 rounded-xl" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-xl" />
          <Skeleton className="h-9 w-32 rounded-xl" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Ticket Thread / Messages Pane */}
        <div className="lg:col-span-2 space-y-4">
          {/* Ticket Header Card */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-6 w-3/4" />
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>

          {/* Ticket Messages Feed */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-5">
            <Skeleton className="h-4 w-32" />
            <div className="space-y-4 pt-2">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Skeleton className="w-7 h-7 rounded-full" />
                      <Skeleton className="h-3.5 w-28" />
                    </div>
                    <Skeleton className="h-2.5 w-20" />
                  </div>
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-4/5" />
                </div>
              ))}
            </div>

            {/* Reply Input Box Placeholder */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <Skeleton className="h-24 w-full rounded-xl" />
              <div className="flex justify-between items-center">
                <Skeleton className="h-8 w-28 rounded-lg" />
                <Skeleton className="h-8 w-32 rounded-lg" />
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Info & Metadata */}
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
            <Skeleton className="h-4 w-28" />
            <div className="space-y-3 pt-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex justify-between items-center py-1">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-3.5 w-28" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Settings Page Skeleton Loader
 */
export function SettingsPageSkeleton() {
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-2">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-3.5 w-72" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Navigation Tabs Sidebar */}
        <div className="space-y-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="p-3.5 rounded-xl bg-white border border-slate-200/90 flex items-center gap-3"
            >
              <Skeleton className="w-5 h-5 rounded" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-2.5 w-32" />
              </div>
            </div>
          ))}
        </div>

        {/* Form Group Card */}
        <div className="lg:col-span-3 space-y-6">
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-6">
            <div className="space-y-1.5 border-b border-slate-100 pb-4">
              <Skeleton className="h-4.5 w-48" />
              <Skeleton className="h-3 w-80" />
            </div>

            {/* Form Fields */}
            <div className="space-y-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-10 w-full rounded-xl" />
                  <Skeleton className="h-2.5 w-60" />
                </div>
              ))}
            </div>

            {/* Toggle Row */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-2.5 w-64" />
              </div>
              <Skeleton className="w-12 h-6 rounded-full" />
            </div>

            {/* Submit Button */}
            <div className="flex justify-end pt-2">
              <Skeleton className="h-10 w-36 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Super Admin Clients Workspace Grid Skeleton Loader
 */
export function AdminClientsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-5 flex flex-col justify-between"
        >
          {/* Card Header */}
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-2.5 w-24" />
                </div>
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-3 w-full" />
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-100 text-center">
            <div className="space-y-1">
              <Skeleton className="h-2.5 w-12 mx-auto" />
              <Skeleton className="h-4 w-8 mx-auto" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-2.5 w-12 mx-auto" />
              <Skeleton className="h-4 w-8 mx-auto" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-2.5 w-12 mx-auto" />
              <Skeleton className="h-4 w-8 mx-auto" />
            </div>
          </div>

          {/* Card Footer Actions */}
          <div className="flex items-center justify-between pt-1 gap-2">
            <Skeleton className="h-9 flex-1 rounded-xl" />
            <Skeleton className="w-9 h-9 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Super Admin Client Configuration Detail Skeleton Loader
 */
export function AdminClientDetailSkeleton() {
  return (
    <div className="max-w-5xl mx-auto space-y-6 py-6">
      {/* Top Nav Breadcrumb */}
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-40" />
      </div>

      {/* Header Profile Card */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Skeleton className="w-14 h-14 rounded-2xl" />
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="h-3 w-56" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-xl" />
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <Skeleton className="h-8 w-28 rounded-lg" />
        <Skeleton className="h-8 w-28 rounded-lg" />
        <Skeleton className="h-8 w-28 rounded-lg" />
        <Skeleton className="h-8 w-28 rounded-lg" />
      </div>

      {/* Main Config Form Group */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-6">
        <div className="space-y-1.5 border-b border-slate-100 pb-4">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-64" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-4">
          <Skeleton className="h-10 w-32 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

/**
 * Full Workspace Layout Shell Skeleton Loader
 */
export function WorkspaceLayoutSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar Skeleton (hidden on mobile) */}
      <aside className="hidden md:flex w-64 bg-white border-r border-slate-200/90 flex-col justify-between p-4 shrink-0">
        <div className="space-y-6">
          {/* Organization Logo / Name */}
          <div className="flex items-center gap-3 px-2 py-2">
            <Skeleton className="w-10 h-10 rounded-xl" />
            <div className="space-y-1.5 flex-1">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-2.5 w-16" />
            </div>
          </div>

          {/* Navigation Items */}
          <div className="space-y-1.5 pt-2">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div
                key={i}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-50/50"
              >
                <Skeleton className="w-5 h-5 rounded-lg" />
                <Skeleton className="h-3.5 w-24" />
              </div>
            ))}
          </div>
        </div>

        {/* User Account / Footer */}
        <div className="pt-4 border-t border-slate-100 flex items-center gap-3 px-2">
          <Skeleton className="w-9 h-9 rounded-full" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-2.5 w-28" />
          </div>
        </div>
      </aside>

      {/* Main Area Skeleton */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200/90 px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="w-8 h-8 rounded-full" />
            <Skeleton className="w-8 h-8 rounded-full" />
          </div>
        </header>

        {/* Content Area */}
        <main className="p-6 md:p-8 max-w-7xl w-full mx-auto space-y-8">
          <DashboardOverviewSkeleton />
        </main>
      </div>
    </div>
  );
}

/**
 * Super Admin Portal Layout Shell Skeleton Loader
 */
export function AdminLayoutSkeleton() {
  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 bg-slate-900 flex-col justify-between p-4 shrink-0">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2 py-2">
            <Skeleton className="w-10 h-10 rounded-xl bg-slate-800" />
            <div className="space-y-1.5 flex-1">
              <Skeleton className="h-4 w-28 bg-slate-800" />
              <Skeleton className="h-2.5 w-20 bg-slate-800" />
            </div>
          </div>
          <div className="space-y-2 pt-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-800/60"
              >
                <Skeleton className="w-5 h-5 rounded-lg bg-slate-700" />
                <Skeleton className="h-3.5 w-28 bg-slate-700" />
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 flex items-center gap-3 px-2">
          <Skeleton className="w-9 h-9 rounded-full bg-slate-800" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-3.5 w-20 bg-slate-800" />
            <Skeleton className="h-2.5 w-28 bg-slate-800" />
          </div>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200/90 px-6 flex items-center justify-between">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-8 w-28 rounded-xl" />
        </header>

        <main className="p-6 md:p-8 max-w-7xl w-full mx-auto space-y-8">
          <AdminClientsSkeleton count={6} />
        </main>
      </div>
    </div>
  );
}

/**
 * Login Card Skeleton Loader
 */
export function LoginFormSkeleton() {
  return (
    <div className="bg-zinc-900 border border-zinc-800 py-8 px-6 shadow-xl sm:rounded-2xl sm:px-10 space-y-6">
      {/* Email field */}
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-24 bg-zinc-800" />
        <Skeleton className="h-10 w-full rounded-xl bg-zinc-800/80" />
      </div>

      {/* Password field */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <Skeleton className="h-3.5 w-20 bg-zinc-800" />
          <Skeleton className="h-3 w-28 bg-zinc-800" />
        </div>
        <Skeleton className="h-10 w-full rounded-xl bg-zinc-800/80" />
      </div>

      {/* Submit button */}
      <Skeleton className="h-11 w-full rounded-xl bg-zinc-700" />
    </div>
  );
}
