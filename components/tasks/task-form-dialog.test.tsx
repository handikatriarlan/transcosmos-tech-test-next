import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "@/lib/api";
import type { Task, User } from "@/lib/types";
import { TaskFormDialog } from "./task-form-dialog";

const users: User[] = [
  { id: "u1", name: "Riley Member", email: "riley@example.com", role: "MEMBER" },
  { id: "u2", name: "Avery Admin", email: "avery@example.com", role: "ADMIN" },
];

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "task-1",
    title: "Draft launch plan",
    description: "Outline milestones",
    status: "TODO",
    priority: "MEDIUM",
    dueDate: "2026-12-20T17:00:00.000Z",
    creatorId: "u1",
    assigneeId: "u2",
    createdAt: "2026-12-10T10:00:00.000Z",
    updatedAt: "2026-12-12T10:00:00.000Z",
    creator: users[0],
    assignee: users[1],
    commentCount: 2,
    ...overrides,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("TaskFormDialog", () => {
  it("validates required fields before submitting", async () => {
    const postSpy = vi.spyOn(api, "post");
    const user = userEvent.setup();
    render(
      <TaskFormDialog
        state={{ mode: "create" }}
        users={users}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Create task" }));

    expect(await screen.findByText("Title is required.")).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveFocus();
    expect(postSpy).not.toHaveBeenCalled();
  });

  it("creates a task and passes the saved task to the caller", async () => {
    const created = makeTask({ id: "task-new", title: "Review pull request" });
    const postSpy = vi.spyOn(api, "post").mockResolvedValueOnce(created);
    const onSaved = vi.fn();
    const user = userEvent.setup();
    render(
      <TaskFormDialog
        state={{ mode: "create" }}
        users={users}
        onClose={vi.fn()}
        onSaved={onSaved}
      />,
    );

    await user.type(screen.getByLabelText("Title"), "Review pull request");
    await user.type(screen.getByLabelText("Description"), "Check the auth flow");
    await user.selectOptions(screen.getByLabelText("Priority"), "HIGH");
    await user.selectOptions(screen.getByLabelText("Assignee"), "u2");
    await user.click(screen.getByRole("button", { name: "Create task" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(created, "create"));
    expect(postSpy).toHaveBeenCalledWith("/tasks", {
      title: "Review pull request",
      description: "Check the auth flow",
      status: "TODO",
      priority: "HIGH",
      dueDate: null,
      assigneeId: "u2",
    });
  });

  it("prefills edit values and patches the task", async () => {
    const task = makeTask();
    const updated = makeTask({ title: "Draft launch plan v2", status: "IN_PROGRESS" });
    const patchSpy = vi.spyOn(api, "patch").mockResolvedValueOnce(updated);
    const onSaved = vi.fn();
    const user = userEvent.setup();
    render(
      <TaskFormDialog
        state={{ mode: "edit", task }}
        users={users}
        onClose={vi.fn()}
        onSaved={onSaved}
      />,
    );

    expect(screen.getByLabelText("Title")).toHaveValue("Draft launch plan");
    expect(screen.getByLabelText("Description")).toHaveValue("Outline milestones");
    expect(screen.getByLabelText("Assignee")).toHaveValue("u2");

    await user.clear(screen.getByLabelText("Title"));
    await user.type(screen.getByLabelText("Title"), "Draft launch plan v2");
    await user.selectOptions(screen.getByLabelText("Status"), "IN_PROGRESS");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(updated, "edit"));
    expect(patchSpy).toHaveBeenCalledWith(
      "/tasks/task-1",
      expect.objectContaining({
        title: "Draft launch plan v2",
        description: "Outline milestones",
        status: "IN_PROGRESS",
        priority: "MEDIUM",
        assigneeId: "u2",
      }),
    );
    const payload = patchSpy.mock.calls[0]?.[1] as { dueDate: string | null };
    expect(payload.dueDate).not.toBeNull();
  });

  it("shows the API error inside the dialog when saving fails", async () => {
    vi.spyOn(api, "post").mockRejectedValueOnce(
      new ApiError(400, ["Assignee not found"], "Assignee not found"),
    );
    const onSaved = vi.fn();
    const user = userEvent.setup();
    render(
      <TaskFormDialog
        state={{ mode: "create" }}
        users={users}
        onClose={vi.fn()}
        onSaved={onSaved}
      />,
    );

    await user.type(screen.getByLabelText("Title"), "Plan offsite");
    await user.click(screen.getByRole("button", { name: "Create task" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Assignee not found");
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Create task" })).toBeEnabled();
  });

  it("preserves the assignee option and shows an error hint when the user directory fails", () => {
    const task = makeTask();
    render(
      <TaskFormDialog
        state={{ mode: "edit", task }}
        users={[]}
        usersStatus="error"
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );

    const assigneeSelect = screen.getByLabelText("Assignee");
    expect(assigneeSelect).toHaveValue("u2");
    expect(screen.getByRole("option", { name: "Avery Admin" })).toBeInTheDocument();
    expect(screen.getByText(/Couldn't load the member list/)).toBeInTheDocument();
  });

  it("keeps the dialog element mounted and closes cleanly when state becomes null", () => {
    const origClose = HTMLDialogElement.prototype.close;
    const origShowModal = HTMLDialogElement.prototype.showModal;
    const closeSpy = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    });
    const showModalSpy = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    });
    HTMLDialogElement.prototype.close = closeSpy;
    HTMLDialogElement.prototype.showModal = showModalSpy;

    try {
      const { container, rerender } = render(
        <TaskFormDialog
          state={{ mode: "create" }}
          users={users}
          onClose={vi.fn()}
          onSaved={vi.fn()}
        />,
      );

      const dialog = container.querySelector("dialog");
      expect(dialog).not.toBeNull();
      expect(showModalSpy).toHaveBeenCalledTimes(1);
      expect(dialog).toHaveAttribute("open");

      rerender(
        <TaskFormDialog
          state={null}
          users={users}
          onClose={vi.fn()}
          onSaved={vi.fn()}
        />,
      );

      expect(container.querySelector("dialog")).toBe(dialog);
      expect(closeSpy).toHaveBeenCalledTimes(1);
      expect(dialog).not.toHaveAttribute("open");
    } finally {
      HTMLDialogElement.prototype.close = origClose;
      HTMLDialogElement.prototype.showModal = origShowModal;
    }
  });
});
