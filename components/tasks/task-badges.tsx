import { Badge, type BadgeTone } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS, TASK_STATUSES } from "@/lib/tasks";
import type { TaskPriority, TaskStatus } from "@/lib/types";

const statusTones: Record<TaskStatus, BadgeTone> = {
  TODO: "neutral",
  IN_PROGRESS: "info",
  DONE: "success",
};

const priorityTones: Record<TaskPriority, BadgeTone> = {
  LOW: "neutral",
  MEDIUM: "warning",
  HIGH: "danger",
};

const statusControlClasses: Record<TaskStatus, string> = {
  TODO: "border-line-strong bg-neutral-soft text-ink-soft",
  IN_PROGRESS: "border-info/25 bg-info-soft text-info",
  DONE: "border-success/25 bg-success-soft text-success",
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  return <Badge tone={statusTones[status]}>{TASK_STATUS_LABELS[status]}</Badge>;
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return <Badge tone={priorityTones[priority]}>{TASK_PRIORITY_LABELS[priority]}</Badge>;
}

export function StatusControl({
  status,
  onChange,
  disabled = false,
  label,
}: {
  status: TaskStatus;
  onChange: (status: TaskStatus) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={status}
      disabled={disabled}
      aria-busy={disabled || undefined}
      onChange={(event) => onChange(event.target.value as TaskStatus)}
      className={cn(
        "min-h-11 min-w-[8.75rem] cursor-pointer rounded-control border px-3 py-2 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60",
        statusControlClasses[status],
      )}
    >
      {TASK_STATUSES.map((value) => (
        <option key={value} value={value} className="bg-surface text-ink">
          {TASK_STATUS_LABELS[value]}
        </option>
      ))}
    </select>
  );
}
