import { cn } from "@/lib/cn";

export function Wordmark({
  tone = "ink",
  withDescriptor = false,
  className,
}: {
  tone?: "ink" | "light";
  withDescriptor?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-baseline gap-2.5", className)}>
      <span
        className={cn(
          "text-lg font-semibold tracking-[-0.035em]",
          tone === "light" ? "text-on-ink" : "text-ink",
        )}
      >
        Folio
      </span>
      {withDescriptor && (
        <span className={cn("text-xs", tone === "light" ? "text-on-ink-muted" : "text-muted")}>
          Task workspace
        </span>
      )}
    </span>
  );
}
