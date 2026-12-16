import { CircleAlert } from "lucide-react";
import { Button } from "./button";

export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel = "Try again",
}: {
  title: string;
  description: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-card border border-danger/25 bg-danger-soft/60 px-5 py-8 text-center sm:px-8"
    >
      <span className="mx-auto mb-3 flex size-10 items-center justify-center rounded-control border border-danger/20 bg-surface text-danger">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <h2 className="text-base font-semibold tracking-[-0.01em] text-ink">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ink-soft">{description}</p>
      {onRetry && (
        <div className="mt-4 flex justify-center">
          <Button variant="secondary" size="sm" onClick={onRetry}>
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
