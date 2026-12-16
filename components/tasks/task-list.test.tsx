import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Task, User } from "@/lib/types";
import { TaskList } from "./task-list";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const member: User = {
  id: "u1",
  name: "Riley Member",
  email: "riley@example.com",
  role: "MEMBER",
};
const other: User = {
  id: "u2",
  name: "Jordan Creator",
  email: "jordan@example.com",
  role: "MEMBER",
};

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: "t1",
    title: "Assigned to me",
    description: "A task I only work on",
    status: "TODO",
    priority: "MEDIUM",
    dueDate: null,
    creatorId: other.id,
    assigneeId: member.id,
    createdAt: "2026-12-10T10:00:00.000Z",
    updatedAt: "2026-12-12T10:00:00.000Z",
    creator: other,
    assignee: member,
    commentCount: 1,
    ...overrides,
  };
}

describe("TaskList", () => {
  const assignedTask = makeTask({ id: "t1", title: "Assigned to me" });
  const ownedTask = makeTask({
    id: "t2",
    title: "Created by me",
    creatorId: member.id,
    creator: member,
    assigneeId: other.id,
    assignee: other,
    priority: "HIGH",
    status: "DONE",
  });

  it("lets an assignee change status but hides edit and delete", async () => {
    const onStatusChange = vi.fn();
    const user = userEvent.setup();
    render(
      <TaskList
        tasks={[assignedTask]}
        user={member}
        statusPendingId={null}
        onStatusChange={onStatusChange}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    const table = screen.getByRole("table");
    const statusSelect = within(table).getByLabelText("Status for Assigned to me");
    expect(statusSelect).toBeEnabled();
    expect(within(table).queryByRole("button", { name: "Edit Assigned to me" })).toBeNull();
    expect(within(table).queryByRole("button", { name: "Delete Assigned to me" })).toBeNull();

    await user.selectOptions(statusSelect, "IN_PROGRESS");
    expect(onStatusChange).toHaveBeenCalledWith(assignedTask, "IN_PROGRESS");

    const cards = screen.getByRole("list", { name: "Tasks" });
    expect(within(cards).getByLabelText("Status for Assigned to me")).toBeEnabled();
    expect(within(cards).queryByRole("button", { name: "Edit Assigned to me" })).toBeNull();
  });

  it("shows edit and delete for the creator and renders overdue state", async () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const user = userEvent.setup();
    const overdueTask = makeTask({
      id: "t3",
      title: "Created by me",
      creatorId: member.id,
      creator: member,
      assigneeId: other.id,
      assignee: other,
      priority: "HIGH",
      status: "TODO",
      dueDate: new Date(2020, 0, 10, 12, 0, 0).toISOString(),
    });
    render(
      <TaskList
        tasks={[overdueTask]}
        user={member}
        statusPendingId={null}
        onStatusChange={vi.fn()}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );

    const table = screen.getByRole("table");
    expect(within(table).getByText("High")).toBeInTheDocument();
    expect(within(table).getByText("Overdue")).toBeInTheDocument();
    await user.click(within(table).getByRole("button", { name: "Edit Created by me" }));
    await user.click(within(table).getByRole("button", { name: "Delete Created by me" }));
    expect(onEdit).toHaveBeenCalledWith(overdueTask);
    expect(onDelete).toHaveBeenCalledWith(overdueTask);

    const cards = screen.getByRole("list", { name: "Tasks" });
    expect(within(cards).getByText(/Overdue/)).toBeInTheDocument();
  });

  it("disables the status control while a status update is pending", () => {
    render(
      <TaskList
        tasks={[ownedTask]}
        user={member}
        statusPendingId={ownedTask.id}
        onStatusChange={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    const table = screen.getByRole("table");
    expect(within(table).getByLabelText(`Status for ${ownedTask.title}`)).toBeDisabled();
  });
});
