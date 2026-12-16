import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { EVENT_LABELS, EVENT_NAMES } from "@/lib/events";
import type { EventSummary as EventSummaryData } from "@/lib/types";

export function EventSummary({
  summary,
  loading,
  error,
  onRetry,
}: {
  summary: EventSummaryData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  if (error) {
    return <ErrorState title="Couldn't load event totals" description={error} onRetry={onRetry} />;
  }

  if (loading || !summary) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading event totals"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
      >
        {Array.from({ length: 12 }).map((_, index) => (
          <div key={index} className="rounded-card border border-line bg-surface p-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-2.5 h-7 w-12" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <section aria-label="Event totals" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
      <div className="col-span-2 rounded-card border border-ink-panel bg-ink-panel p-4 text-on-ink sm:col-span-1">
        <p className="text-xs text-on-ink-muted">All events</p>
        <p className="mt-1 text-3xl font-semibold tabular-nums">{summary.total}</p>
      </div>
      {EVENT_NAMES.map((name) => (
        <div key={name} className="rounded-card border border-line bg-surface p-4">
          <p className="truncate text-xs text-muted" title={EVENT_LABELS[name]}>
            {EVENT_LABELS[name]}
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">
            {summary.byEventName[name] ?? 0}
          </p>
        </div>
      ))}
    </section>
  );
}
