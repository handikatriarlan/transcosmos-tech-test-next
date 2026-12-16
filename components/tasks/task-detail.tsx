"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  FileQuestion,
  LockKeyhole,
  MessageSquare,
  Pencil,
  Trash2,
} from "lucide-react";
import { CommentsSection } from "@/components/comments/comments-section";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonStyles } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useCurrentUser } from "@/components/layout/user-context";
import { ApiError, api, getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatCount, formatDate } from "@/lib/format";
import { getTaskPermissions, isOverdue } from "@/lib/tasks";
import { trackEvent } from "@/lib/tracker";
import type { Task, TaskStatus } from "@/lib/types";
import { useUsers } from "@/lib/use-users";
import { PriorityBadge, StatusBadge, StatusControl } from "./task-badges";
import { TaskFormDialog, type TaskFormMode } from "./task-form-dialog";

interface DetailState {
  key: string;
  task: Task | null;
  errorStatus: number | null;
  errorMessage: string | null;
}

function DetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading task" className="space-y-6">
      <Skeleton className="h-5 w-28" />
      <div className="space-y-3">
        <Skeleton className="h-8 w-2/3" />
        <div className="flex gap-2">
          <Skeleton className="h-11 w-32" />
          <Skeleton className="h-11 w-20" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="space-y-6">
          <Skeleton className="h-40 w-full rounded-card" />
          <Skeleton className="h-80 w-full rounded-card" />
        </div>
        <Skeleton className="h-64 w-full rounded-card" />
      </div>
    </div>
  );
}

export function TaskDetail({ taskId }: { taskId: string }) {
  const user = useCurrentUser();
  const toast = useToast();
  const router = useRouter();
  const usersState = useUsers();

  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<DetailState | null>(null);
  const [statusPending, setStatusPending] = useState(false);
  const [formState, setFormState] = useState<TaskFormMode | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(
    () => () => {
      setDeleting(false);
      setStatusPending(false);
      setDeleteOpen(false);
      setFormState(null);
    },
    [],
  );

  const requestKey = `${taskId}#${reloadToken}`;
  const current = state?.key === requestKey ? state : null;

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    api
      .get<Task>(`/tasks/${taskId}`, { signal: controller.signal })
      .then((task) => {
        if (active) setState({ key: requestKey, task, errorStatus: null, errorMessage: null });
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        setState({
          key: requestKey,
          task: null,
          errorStatus: error instanceof ApiError ? error.status : 0,
          errorMessage: getErrorMessage(error),
        });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [taskId, requestKey]);

  const task = current?.task ?? null;

  function replaceTask(updated: Task) {
    setState((previous) =>
      previous?.key === requestKey ? { ...previous, task: updated } : previous,
    );
  }

  async function handleStatusChange(status: TaskStatus) {
    if (!task || status === task.status || statusPending) return;
    setStatusPending(true);
    try {
      const updated = await api.patch<Task>(`/tasks/${task.id}`, { status });
      replaceTask(updated);
      trackEvent("task_status_changed", { taskId: task.id, from: task.status, to: status });
      toast({
        title: "Status updated",
        description: `This task is now ${status === "IN_PROGRESS" ? "in progress" : status === "DONE" ? "done" : "to do"}.`,
        tone: "success",
      });
    } catch (error) {
      toast({ title: "Could not update status", description: getErrorMessage(error), tone: "error" });
    } finally {
      setStatusPending(false);
    }
  }

  function handleSaved(updated: Task) {
    setFormState(null);
    replaceTask(updated);
    trackEvent("task_updated", { taskId: updated.id });
    toast({ title: "Task updated", description: "Your changes were saved.", tone: "success" });
  }

  async function handleDelete() {
    if (!task || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/tasks/${task.id}`);
      trackEvent("task_deleted", { taskId: task.id });
      toast({ title: "Task deleted", description: `"${task.title}" was removed.`, tone: "success" });
      setDeleteOpen(false);
      router.push("/tasks");
    } catch (error) {
      toast({ title: "Could not delete task", description: getErrorMessage(error), tone: "error" });
    } finally {
      setDeleting(false);
    }
  }

  function handleCommentCreated() {
    setState((previous) =>
      previous?.key === requestKey && previous.task
        ? {
            ...previous,
            task: { ...previous.task, commentCount: previous.task.commentCount + 1 },
          }
        : previous,
    );
  }

  const backLink = (
    <Link
      href="/tasks"
      className="-ml-1 inline-flex min-h-11 items-center gap-1.5 self-start text-sm text-muted transition-colors hover:text-ink"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      Back to tasks
    </Link>
  );

  if (current === null) {
    return (
      <div className="space-y-4">
        {backLink}
        <DetailSkeleton />
      </div>
    );
  }

  if (!task) {
    if (current.errorStatus === 403) {
      return (
        <div className="space-y-4">
          {backLink}
          <EmptyState
            icon={LockKeyhole}
            title="You don't have access to this task"
            description="Only the task creator, its assignee, or an admin can open this task."
            action={
              <Link href="/tasks" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                Back to tasks
              </Link>
            }
          />
        </div>
      );
    }
    if (current.errorStatus === 404 || current.errorStatus === 400) {
      return (
        <div className="space-y-4">
          {backLink}
          <EmptyState
            icon={FileQuestion}
            title="Task not found"
            description="This task may have been deleted, or the link is incorrect."
            action={
              <Link href="/tasks" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                Back to tasks
              </Link>
            }
          />
        </div>
      );
    }
    return (
      <div className="space-y-4">
        {backLink}
        <ErrorState
          title="Couldn't load this task"
          description={current.errorMessage ?? "Something went wrong. Please try again."}
          onRetry={() => setReloadToken((value) => value + 1)}
        />
      </div>
    );
  }

  const permissions = getTaskPermissions(task, user);
  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <div className="space-y-5">
      {backLink}

      <header className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-3">
            <h1 className="break-words text-2xl font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-3xl">
              {task.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2.5">
              {permissions.canChangeStatus ? (
                <StatusControl
                  status={task.status}
                  label="Task status"
                  disabled={statusPending}
                  onChange={handleStatusChange}
                />
              ) : (
                <StatusBadge status={task.status} />
              )}
              <PriorityBadge priority={task.priority} />
              {task.dueDate && (
                <span
                  className={cn(
                    "inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium tabular-nums",
                    overdue
                      ? "border-danger/25 bg-danger-soft text-danger"
                      : "border-line bg-neutral-soft text-ink-soft",
                  )}
                >
                  <CalendarDays aria-hidden="true" className="size-3.5" />
                  {formatDate(task.dueDate)}
                  {overdue && " · Overdue"}
                </span>
              )}
            </div>
          </div>

          {(permissions.canEdit || permissions.canDelete) && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {permissions.canEdit && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setFormState({ mode: "edit", task })}
                >
                  <Pencil aria-hidden="true" className="size-4" />
                  Edit
                </Button>
              )}
              {permissions.canDelete && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="border-danger/30 text-danger hover:bg-danger-soft hover:text-danger"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                  Delete
                </Button>
              )}
            </div>
          )}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
        <div className="min-w-0 space-y-6">
          <section
            aria-labelledby="description-heading"
            className="rounded-card border border-line bg-surface p-5 sm:p-6"
          >
            <h2 id="description-heading" className="text-sm font-semibold text-ink">
              Description
            </h2>
            {task.description ? (
              <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-ink-soft">
                {task.description}
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted">No description was added for this task.</p>
            )}
          </section>

          <CommentsSection taskId={task.id} onCommentCreated={handleCommentCreated} />
        </div>

        <aside
          aria-label="Task details"
          className="rounded-card border border-line bg-surface p-5 lg:sticky lg:top-8"
        >
          <h2 className="text-sm font-semibold text-ink">Details</h2>
          <dl className="mt-4 space-y-4 text-sm">
            <div className="space-y-1">
              <dt className="text-xs text-muted">Assignee</dt>
              <dd className="mt-1.5">
                {task.assignee ? (
                  <span className="flex min-w-0 items-center gap-2">
                    <Avatar name={task.assignee.name} size="sm" decorative />
                    <span className="truncate text-sm text-ink-soft">{task.assignee.name}</span>
                  </span>
                ) : (
                  <span className="text-sm text-muted">Unassigned</span>
                )}
              </dd>
            </div>
            <div className="space-y-1">
              <dt className="text-xs text-muted">Creator</dt>
              <dd className="mt-1.5">
                <span className="flex min-w-0 items-center gap-2">
                  <Avatar name={task.creator.name} size="sm" decorative />
                  <span className="truncate text-sm text-ink-soft">{task.creator.name}</span>
                </span>
              </dd>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs text-muted">Created</dt>
                <dd className="mt-1.5 text-[13px] tabular-nums text-ink-soft">
                  {formatDate(task.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Updated</dt>
                <dd className="mt-1.5 text-[13px] tabular-nums text-ink-soft">
                  {formatDate(task.updatedAt)}
                </dd>
              </div>
            </div>
            <div className="border-t border-line pt-4">
              <dt className="text-xs text-muted">Comments</dt>
              <dd className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-ink tabular-nums">
                <MessageSquare aria-hidden="true" className="size-4 text-muted" />
                {formatCount(task.commentCount, "comment")}
              </dd>
            </div>
          </dl>
        </aside>
      </div>

      <TaskFormDialog
        state={formState}
        users={usersState.users}
        usersStatus={usersState.status}
        onClose={() => setFormState(null)}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => {
          if (!deleting) setDeleteOpen(false);
        }}
        onConfirm={handleDelete}
        title="Delete task?"
        description={`"${task.title}" and its comments will be permanently removed. This action cannot be undone.`}
        confirmLabel="Delete task"
        loading={deleting}
      />
    </div>
  );
}
