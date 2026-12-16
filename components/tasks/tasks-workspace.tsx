"use client";

import { useEffect, useRef, useState } from "react";
import { ListTodo, Plus, SearchX } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { useCurrentUser } from "@/components/layout/user-context";
import { api, getErrorMessage } from "@/lib/api";
import {
  DEFAULT_TASK_FILTERS,
  TASKS_PAGE_SIZE,
  buildTaskQuery,
  hasActiveTaskFilters,
  type TaskFilters as TaskFiltersValue,
} from "@/lib/tasks";
import { useUsers } from "@/lib/use-users";
import { trackEvent } from "@/lib/tracker";
import type { EventMetadata, Paginated, PaginationMeta, Task, TaskStatus } from "@/lib/types";
import { TaskFilters } from "./task-filters";
import { TaskFormDialog, type TaskFormMode } from "./task-form-dialog";
import { TaskList } from "./task-list";

interface TasksState {
  key: string;
  tasks: Task[];
  meta: PaginationMeta;
  error: string | null;
}

const EMPTY_META: PaginationMeta = { page: 1, limit: TASKS_PAGE_SIZE, total: 0, totalPages: 0 };

function buildTaskSearchMetadata(nextFilters: TaskFiltersValue, sortChanged = false): EventMetadata {
  const metadata: EventMetadata = {};
  if (nextFilters.search) metadata.query = nextFilters.search;
  if (nextFilters.status) metadata.status = nextFilters.status;
  if (nextFilters.priority) metadata.priority = nextFilters.priority;
  if (nextFilters.assigneeId) metadata.assigneeId = nextFilters.assigneeId;
  if (sortChanged || nextFilters.sort !== DEFAULT_TASK_FILTERS.sort) {
    metadata.sort = nextFilters.sort;
  }
  return metadata;
}

function TaskListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading tasks" className="space-y-3">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="rounded-card border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center gap-4">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-3/4" />
            </div>
            <Skeleton className="h-8 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TasksWorkspace() {
  const user = useCurrentUser();
  const toast = useToast();
  const usersState = useUsers();

  const [filters, setFilters] = useState<TaskFiltersValue>(DEFAULT_TASK_FILTERS);
  const filtersRef = useRef(filters);
  const [searchInput, setSearchInput] = useState("");
  const appliedSearchRef = useRef("");
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<TasksState | null>(null);
  const [formState, setFormState] = useState<TaskFormMode | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [statusPendingId, setStatusPendingId] = useState<string | null>(null);

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  useEffect(
    () => () => {
      setDeleting(false);
      setStatusPendingId(null);
    },
    [],
  );

  const queryString = buildTaskQuery(filters);
  const requestKey = `${queryString}#${reloadToken}`;
  const current = state?.key === requestKey ? state : null;

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    api
      .get<Paginated<Task>>(`/tasks?${queryString}`, { signal: controller.signal })
      .then((response) => {
        if (active) {
          setState({ key: requestKey, tasks: response.data, meta: response.meta, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        setState({ key: requestKey, tasks: [], meta: EMPTY_META, error: getErrorMessage(error) });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [queryString, requestKey]);

  useEffect(() => {
    const query = searchInput.trim();
    if (query === appliedSearchRef.current) return;
    const timer = setTimeout(() => {
      appliedSearchRef.current = query;
      setFilters((currentFilters) => ({ ...currentFilters, search: query, page: 1 }));
      if (query) {
        const nextFilters = { ...filtersRef.current, search: query, page: 1 };
        trackEvent("task_search", buildTaskSearchMetadata(nextFilters));
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const filtersActive = hasActiveTaskFilters(filters) || searchInput.trim().length > 0;

  function reload() {
    setReloadToken((value) => value + 1);
  }

  function handleFilterChange(
    patch: Partial<Pick<TaskFiltersValue, "status" | "priority" | "assigneeId" | "sort">>,
  ) {
    const nextFilters = { ...filters, ...patch, page: 1 };
    setFilters(nextFilters);
    const metadata = buildTaskSearchMetadata(nextFilters, patch.sort !== undefined);
    if (Object.keys(metadata).length > 0) {
      trackEvent("task_search", metadata);
    }
  }

  function clearFilters() {
    setSearchInput("");
    appliedSearchRef.current = "";
    setFilters(DEFAULT_TASK_FILTERS);
  }

  async function handleStatusChange(task: Task, status: TaskStatus) {
    if (status === task.status || statusPendingId) return;
    setStatusPendingId(task.id);
    try {
      const updated = await api.patch<Task>(`/tasks/${task.id}`, { status });
      trackEvent("task_status_changed", { taskId: task.id, from: task.status, to: status });
      toast({
        title: "Status updated",
        description: `"${task.title}" is now ${status === "IN_PROGRESS" ? "in progress" : status === "DONE" ? "done" : "to do"}.`,
        tone: "success",
      });
      if (filters.status) {
        const wasLastOnPage =
          updated.status !== filters.status && current?.tasks.length === 1 && filters.page > 1;
        if (wasLastOnPage) {
          setFilters((currentFilters) => ({ ...currentFilters, page: currentFilters.page - 1 }));
        }
        reload();
      } else {
        setState((previous) =>
          previous?.key === requestKey
            ? {
                ...previous,
                tasks: previous.tasks.map((item) => (item.id === updated.id ? updated : item)),
              }
            : previous,
        );
      }
    } catch (error) {
      toast({ title: "Could not update status", description: getErrorMessage(error), tone: "error" });
    } finally {
      setStatusPendingId(null);
    }
  }

  function handleSaved(task: Task, mode: "create" | "edit") {
    setFormState(null);
    trackEvent(mode === "create" ? "task_created" : "task_updated", { taskId: task.id });
    toast({
      title: mode === "create" ? "Task created" : "Task updated",
      description:
        mode === "create"
          ? `"${task.title}" was added to the workspace.`
          : `"${task.title}" was saved.`,
      tone: "success",
    });
    if (mode === "create") {
      setFilters((currentFilters) => ({ ...currentFilters, page: 1 }));
    }
    reload();
  }

  async function handleDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/tasks/${deleteTarget.id}`);
      trackEvent("task_deleted", { taskId: deleteTarget.id });
      toast({
        title: "Task deleted",
        description: `"${deleteTarget.title}" was removed.`,
        tone: "success",
      });
      const wasLastOnPage = current?.tasks.length === 1 && filters.page > 1;
      setDeleteTarget(null);
      if (wasLastOnPage) {
        setFilters((currentFilters) => ({ ...currentFilters, page: currentFilters.page - 1 }));
      }
      reload();
    } catch (error) {
      toast({ title: "Could not delete task", description: getErrorMessage(error), tone: "error" });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-sm text-muted">Workspace</p>
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-[28px]">
            Tasks
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted">
            Everything in motion, from the first note to the last comment.
          </p>
        </div>
        <Button
          onClick={() => setFormState({ mode: "create" })}
          className="self-start sm:self-auto"
        >
          <Plus aria-hidden="true" className="size-4" />
          New task
        </Button>
      </header>

      <TaskFilters
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        filters={filters}
        users={usersState.users}
        showClear={filtersActive}
        onFilterChange={handleFilterChange}
        onClear={clearFilters}
      />

      {current === null ? (
        <TaskListSkeleton />
      ) : current.error ? (
        <ErrorState title="Couldn't load tasks" description={current.error} onRetry={reload} />
      ) : current.tasks.length === 0 ? (
        filtersActive ? (
          <EmptyState
            icon={SearchX}
            title="No tasks match these filters"
            description="Try a different search term, or clear the filters to see everything in your workspace."
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={ListTodo}
            title="No tasks yet"
            description="Create the first task to start tracking work in this workspace."
            action={
              <Button onClick={() => setFormState({ mode: "create" })}>
                <Plus aria-hidden="true" className="size-4" />
                New task
              </Button>
            }
          />
        )
      ) : (
        <div className="space-y-4">
          <TaskList
            tasks={current.tasks}
            user={user}
            statusPendingId={statusPendingId}
            onStatusChange={handleStatusChange}
            onEdit={(task) => setFormState({ mode: "edit", task })}
            onDelete={(task) => setDeleteTarget(task)}
          />
          <Pagination
            page={current.meta.page}
            totalPages={current.meta.totalPages}
            total={current.meta.total}
            onPageChange={(page) =>
              setFilters((currentFilters) => ({ ...currentFilters, page }))
            }
            disabled={statusPendingId !== null}
            itemLabel="tasks"
          />
        </div>
      )}

      <TaskFormDialog
        state={formState}
        users={usersState.users}
        usersStatus={usersState.status}
        onClose={() => setFormState(null)}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        title="Delete task?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" and its comments will be permanently removed. This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete task"
        loading={deleting}
      />
    </div>
  );
}
