// app/dashboard/[clientSlug]/loading.tsx
export default function DashboardLoading() {
  return (
    <div className="flex h-[80vh] w-full items-center justify-center bg-zinc-950">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-800 border-t-zinc-200" />
        <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
          Loading Workspace...
        </p>
      </div>
    </div>
  );
}
