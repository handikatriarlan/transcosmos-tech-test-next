import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-card border border-dashed border-line-strong bg-surface-muted/70 px-5 py-12 text-center sm:px-8">
      {Icon && (
        <span className="mx-auto mb-4 flex size-11 items-center justify-center rounded-control border border-line bg-surface text-ink-soft">
          <Icon aria-hidden="true" className="size-5" />
        </span>
      )}
      <h2 className="text-base font-semibold tracking-[-0.01em] text-ink">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
