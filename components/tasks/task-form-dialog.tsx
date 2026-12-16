"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { ApiError, api } from "@/lib/api";
import { TASK_PRIORITIES, TASK_PRIORITY_LABELS, TASK_STATUSES, TASK_STATUS_LABELS, fromDateInputValue, toDateInputValue } from "@/lib/tasks";
import type { Task, TaskPriority, TaskStatus, User } from "@/lib/types";
import { validateTaskForm, type FieldErrors } from "@/lib/validation";

export type TaskFormMode = { mode: "create" } | { mode: "edit"; task: Task };

type FormField = "title" | "description" | "status" | "priority" | "dueDate" | "assigneeId";

interface FormState {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  assigneeId: string;
}

function initialState(state: TaskFormMode): FormState {
  if (state.mode === "edit") {
    const { task } = state;
    return {
      title: task.title,
      description: task.description ?? "",
      status: task.status,
      priority: task.priority,
      dueDate: toDateInputValue(task.dueDate),
      assigneeId: task.assigneeId ?? "",
    };
  }
  return { title: "", description: "", status: "TODO", priority: "MEDIUM", dueDate: "", assigneeId: "" };
}

function TaskFormFields({
  state,
  users,
  usersStatus,
  submitting,
  onSubmittingChange,
  onSaved,
}: {
  state: TaskFormMode;
  users: User[];
  usersStatus: "loading" | "ready" | "error";
  submitting: boolean;
  onSubmittingChange: (submitting: boolean) => void;
  onSaved: (task: Task, mode: "create" | "edit") => void;
}) {
  const isEdit = state.mode === "edit";
  const [values, setValues] = useState<FormState>(() => initialState(state));
  const [errors, setErrors] = useState<FieldErrors<"title" | "description" | "dueDate">>({});
  const [formError, setFormError] = useState<string | null>(null);

  const fallbackAssignee =
    isEdit &&
    state.task.assignee &&
    !users.some((user) => user.id === state.task.assignee?.id)
      ? state.task.assignee
      : null;

  function update<K extends FormField>(field: K, value: FormState[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    if (field === "title" && errors.title) {
      setErrors((current) => ({ ...current, title: undefined }));
    } else if (field === "description" && errors.description) {
      setErrors((current) => ({ ...current, description: undefined }));
    } else if (field === "dueDate" && errors.dueDate) {
      setErrors((current) => ({ ...current, dueDate: undefined }));
    }
    if (formError) setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validateTaskForm({
      title: values.title,
      description: values.description,
      dueDate: values.dueDate,
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const firstField = Object.keys(nextErrors)[0];
      document.getElementById(`task-${firstField}`)?.focus();
      return;
    }

    const title = values.title.trim();
    const description = values.description.trim();
    const dueDate = fromDateInputValue(values.dueDate);
    const assigneeId = values.assigneeId || null;

    onSubmittingChange(true);
    setFormError(null);
    try {
      const task = isEdit
        ? await api.patch<Task>(`/tasks/${state.task.id}`, {
            title,
            description: description || null,
            status: values.status,
            priority: values.priority,
            dueDate,
            assigneeId,
          })
        : await api.post<Task>("/tasks", {
            title,
            ...(description ? { description } : {}),
            status: values.status,
            priority: values.priority,
            dueDate,
            assigneeId,
          });
      onSubmittingChange(false);
      onSaved(task, state.mode);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 403) setFormError("You don't have permission to make this change.");
        else setFormError(error.message);
      } else {
        setFormError("Something went wrong. Please try again.");
      }
      onSubmittingChange(false);
    }
  }

  return (
    <form id="task-form" noValidate onSubmit={handleSubmit} className="space-y-4">
      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-control border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm text-danger"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="task-title" className="block text-sm font-medium text-ink">
          Title
        </label>
        <Input
          id="task-title"
          name="title"
          type="text"
          data-autofocus
          placeholder="What needs to get done?"
          value={values.title}
          onChange={(event) => update("title", event.target.value)}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? "task-title-error" : undefined}
          required
        />
        {errors.title && (
          <p id="task-title-error" className="flex items-start gap-1.5 text-sm text-danger">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {errors.title}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="task-description" className="block text-sm font-medium text-ink">
          Description
        </label>
        <Textarea
          id="task-description"
          name="description"
          placeholder="Add context, links, or acceptance notes (optional)."
          value={values.description}
          onChange={(event) => update("description", event.target.value)}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? "task-description-error" : undefined}
        />
        {errors.description && (
          <p id="task-description-error" className="flex items-start gap-1.5 text-sm text-danger">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {errors.description}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="task-status" className="block text-sm font-medium text-ink">
            Status
          </label>
          <Select
            id="task-status"
            name="status"
            value={values.status}
            onChange={(event) => update("status", event.target.value as TaskStatus)}
          >
            {TASK_STATUSES.map((status) => (
              <option key={status} value={status}>
                {TASK_STATUS_LABELS[status]}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="task-priority" className="block text-sm font-medium text-ink">
            Priority
          </label>
          <Select
            id="task-priority"
            name="priority"
            value={values.priority}
            onChange={(event) => update("priority", event.target.value as TaskPriority)}
          >
            {TASK_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {TASK_PRIORITY_LABELS[priority]}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="task-dueDate" className="block text-sm font-medium text-ink">
            Due date
          </label>
          <Input
            id="task-dueDate"
            name="dueDate"
            type="date"
            value={values.dueDate}
            onChange={(event) => update("dueDate", event.target.value)}
            aria-invalid={Boolean(errors.dueDate)}
            aria-describedby={errors.dueDate ? "task-dueDate-error" : undefined}
          />
          {errors.dueDate && (
            <p id="task-dueDate-error" className="flex items-start gap-1.5 text-sm text-danger">
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {errors.dueDate}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="task-assigneeId" className="block text-sm font-medium text-ink">
            Assignee
          </label>
          <Select
            id="task-assigneeId"
            name="assigneeId"
            value={values.assigneeId}
            onChange={(event) => update("assigneeId", event.target.value)}
            aria-describedby={usersStatus === "error" ? "task-assigneeId-hint" : undefined}
          >
            <option value="">Unassigned</option>
            {fallbackAssignee && (
              <option value={fallbackAssignee.id}>{fallbackAssignee.name}</option>
            )}
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </Select>
          {usersStatus === "error" && (
            <p id="task-assigneeId-hint" className="text-xs text-muted">
              Couldn&apos;t load the member list. Keep the current assignee or try again later.
            </p>
          )}
        </div>
      </div>
    </form>
  );
}

export function TaskFormDialog({
  state,
  users,
  usersStatus = "ready",
  onClose,
  onSaved,
}: {
  state: TaskFormMode | null;
  users: User[];
  usersStatus?: "loading" | "ready" | "error";
  onClose: () => void;
  onSaved: (task: Task, mode: "create" | "edit") => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const isEdit = state?.mode === "edit";

  useEffect(
    () => () => {
      setSubmitting(false);
    },
    [],
  );

  return (
    <Dialog
      open={Boolean(state)}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title={isEdit ? "Edit task" : "New task"}
      description={
        isEdit
          ? "Update the details, assignment, or timing for this task."
          : "Add a task to the workspace. You can fill in the details now or come back later."
      }
      size="lg"
      footer={
        state ? (
          <>
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="task-form" loading={submitting}>
              {isEdit ? "Save changes" : "Create task"}
            </Button>
          </>
        ) : undefined
      }
    >
      {state ? (
        <TaskFormFields
          key={state.mode === "edit" ? state.task.id : "create"}
          state={state}
          users={users}
          usersStatus={usersStatus}
          submitting={submitting}
          onSubmittingChange={setSubmitting}
          onSaved={onSaved}
        />
      ) : null}
    </Dialog>
  );
}
