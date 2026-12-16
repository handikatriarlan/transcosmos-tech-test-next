import { Skeleton } from "@/components/ui/skeleton";

export function AppShellFallback() {
  return (
    <div aria-busy="true" aria-label="Loading your workspace" className="min-h-dvh lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <div className="hidden border-r border-line bg-canvas-deep/80 p-5 lg:block">
        <Skeleton className="h-6 w-24" />
        <div className="mt-10 space-y-2">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      </div>
      <div className="min-w-0">
        <div className="flex h-16 items-center justify-between border-b border-line px-4 lg:hidden">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-11 w-24" />
        </div>
        <div className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-10 pt-6 sm:px-6 lg:px-10 lg:pt-8">
          <div className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-56" />
          </div>
          <Skeleton className="h-64 w-full rounded-card" />
        </div>
      </div>
    </div>
  );
}
