"use client";

import Link from "next/link";
import { CalendarDays, MessageSquare, Pencil, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatCount, formatDate } from "@/lib/format";
import { getTaskPermissions, isOverdue } from "@/lib/tasks";
import type { Task, TaskStatus, User } from "@/lib/types";
import { PriorityBadge, StatusBadge, StatusControl } from "./task-badges";

interface TaskListProps {
  tasks: Task[];
  user: User;
  statusPendingId: string | null;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

function DueLabel({ dueDate, status }: { dueDate: string | null; status: Task["status"] }) {
  if (!dueDate) {
    return <span className="text-sm text-muted">None</span>;
  }
  const overdue = isOverdue(dueDate, status);
  return (
    <span className={cn("text-sm tabular-nums", overdue ? "font-medium text-danger" : "text-ink-soft")}>
      {formatDate(dueDate)}
      {overdue && <span className="block text-xs font-medium text-danger">Overdue</span>}
    </span>
  );
}

function AssigneeLabel({ assignee }: { assignee: User | null }) {
  if (!assignee) return <span className="text-sm text-muted">Unassigned</span>;
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar name={assignee.name} size="sm" decorative />
      <span className="truncate text-sm text-ink-soft">{assignee.name}</span>
    </span>
  );
}

export function TaskList({
  tasks,
  user,
  statusPendingId,
  onStatusChange,
  onEdit,
  onDelete,
}: TaskListProps) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-card border border-line bg-surface xl:block">
        <table className="w-full table-fixed border-collapse text-left">
          <caption className="sr-only">Tasks</caption>
          <thead>
            <tr className="border-b border-line bg-surface-muted/70">
              <th scope="col" className="w-auto px-4 py-3 text-xs font-medium text-muted">
                Task
              </th>
              <th scope="col" className="w-[11rem] px-3 py-3 text-xs font-medium text-muted">
                Status
              </th>
              <th scope="col" className="w-[6.5rem] px-3 py-3 text-xs font-medium text-muted">
                Priority
              </th>
              <th scope="col" className="w-[10rem] px-3 py-3 text-xs font-medium text-muted">
                Assignee
              </th>
              <th scope="col" className="w-[7.75rem] px-3 py-3 text-xs font-medium text-muted">
                Due
              </th>
              <th scope="col" className="w-[7.75rem] px-3 py-3 text-right text-xs font-medium text-muted">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {tasks.map((task) => {
              const permissions = getTaskPermissions(task, user);
              return (
                <tr key={task.id} className="align-middle transition-colors hover:bg-surface-muted/60">
                  <td className="px-4 py-3.5">
                    <Link
                      href={`/tasks/${task.id}`}
                      className="line-clamp-1 text-sm font-semibold text-ink underline-offset-4 hover:text-accent hover:underline"
                    >
                      {task.title}
                    </Link>
                    {task.description && (
                      <p className="mt-1 line-clamp-1 text-xs leading-relaxed text-muted">
                        {task.description}
                      </p>
                    )}
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted tabular-nums">
                      <MessageSquare aria-hidden="true" className="size-3.5" />
                      {formatCount(task.commentCount, "comment")}
                    </p>
                  </td>
                  <td className="px-3 py-3.5">
                    {permissions.canChangeStatus ? (
                      <StatusControl
                        status={task.status}
                        label={`Status for ${task.title}`}
                        disabled={statusPendingId === task.id}
                        onChange={(status) => onStatusChange(task, status)}
                      />
                    ) : (
                      <StatusBadge status={task.status} />
                    )}
                  </td>
                  <td className="px-3 py-3.5">
                    <PriorityBadge priority={task.priority} />
                  </td>
                  <td className="px-3 py-3.5">
                    <AssigneeLabel assignee={task.assignee} />
                  </td>
                  <td className="px-3 py-3.5">
                    <DueLabel dueDate={task.dueDate} status={task.status} />
                  </td>
                  <td className="px-3 py-3.5">
                    {(permissions.canEdit || permissions.canDelete) && (
                      <div className="flex items-center justify-end gap-1">
                        {permissions.canEdit && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${task.title}`}
                            title="Edit task"
                            onClick={() => onEdit(task)}
                          >
                            <Pencil aria-hidden="true" className="size-4" />
                          </Button>
                        )}
                        {permissions.canDelete && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${task.title}`}
                            title="Delete task"
                            className="text-muted hover:text-danger"
                            onClick={() => onDelete(task)}
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                          </Button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul aria-label="Tasks" className="space-y-3 xl:hidden">
        {tasks.map((task) => {
          const permissions = getTaskPermissions(task, user);
          const hasActions = permissions.canEdit || permissions.canDelete;
          return (
            <li key={task.id} className="rounded-card border border-line bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/tasks/${task.id}`}
                    className="text-sm font-semibold leading-snug text-ink underline-offset-4 hover:text-accent hover:underline"
                  >
                    {task.title}
                  </Link>
                  {task.description && (
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted">
                      {task.description}
                    </p>
                  )}
                </div>
                {hasActions && (
                  <div className="-mr-2 -mt-2 flex shrink-0 items-center">
                    {permissions.canEdit && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${task.title}`}
                        title="Edit task"
                        onClick={() => onEdit(task)}
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                      </Button>
                    )}
                    {permissions.canDelete && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${task.title}`}
                        title="Delete task"
                        className="text-muted hover:text-danger"
                        onClick={() => onDelete(task)}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {permissions.canChangeStatus ? (
                  <StatusControl
                    status={task.status}
                    label={`Status for ${task.title}`}
                    disabled={statusPendingId === task.id}
                    onChange={(status) => onStatusChange(task, status)}
                  />
                ) : (
                  <StatusBadge status={task.status} />
                )}
                <PriorityBadge priority={task.priority} />
                {task.dueDate && (
                  <span
                    className={cn(
                      "inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium tabular-nums",
                      isOverdue(task.dueDate, task.status)
                        ? "border-danger/25 bg-danger-soft text-danger"
                        : "border-line bg-neutral-soft text-ink-soft",
                    )}
                  >
                    <CalendarDays aria-hidden="true" className="size-3.5" />
                    {formatDate(task.dueDate)}
                    {isOverdue(task.dueDate, task.status) && " · Overdue"}
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
                <AssigneeLabel assignee={task.assignee} />
                <span className="flex shrink-0 items-center gap-1 text-xs text-muted tabular-nums">
                  <MessageSquare aria-hidden="true" className="size-3.5" />
                  {formatCount(task.commentCount, "comment")}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
