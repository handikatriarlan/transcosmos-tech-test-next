import { describe, expect, it } from "vitest";
import {
  DEFAULT_TASK_FILTERS,
  buildCommentQuery,
  buildTaskQuery,
  fromDateInputValue,
  getTaskPermissions,
  hasActiveTaskFilters,
  isOverdue,
  resolveSortOption,
  toDateInputValue,
} from "./tasks";

describe("buildTaskQuery", () => {
  it("builds the default query with pagination and default sort", () => {
    const params = new URLSearchParams(buildTaskQuery(DEFAULT_TASK_FILTERS));
    expect(params.get("page")).toBe("1");
    expect(params.get("limit")).toBe("10");
    expect(params.get("sortBy")).toBe("updatedAt");
    expect(params.get("sortOrder")).toBe("desc");
    expect(params.has("search")).toBe(false);
    expect(params.has("status")).toBe(false);
    expect(params.has("priority")).toBe(false);
    expect(params.has("assigneeId")).toBe(false);
  });

  it("includes trimmed search, filters, and the selected sort", () => {
    const params = new URLSearchParams(
      buildTaskQuery({
        search: "  launch plan  ",
        status: "IN_PROGRESS",
        priority: "HIGH",
        assigneeId: "user-1",
        sort: "due_asc",
        page: 2,
      }),
    );
    expect(params.get("search")).toBe("launch plan");
    expect(params.get("status")).toBe("IN_PROGRESS");
    expect(params.get("priority")).toBe("HIGH");
    expect(params.get("assigneeId")).toBe("user-1");
    expect(params.get("sortBy")).toBe("dueDate");
    expect(params.get("sortOrder")).toBe("asc");
    expect(params.get("page")).toBe("2");
  });

  it("falls back to the default sort for unknown values and clamps pages", () => {
    expect(resolveSortOption("nope").value).toBe("updated_desc");
    const params = new URLSearchParams(
      buildTaskQuery({ ...DEFAULT_TASK_FILTERS, sort: "nope", page: 0 }),
    );
    expect(params.get("sortBy")).toBe("updatedAt");
    expect(params.get("page")).toBe("1");
  });
});

describe("hasActiveTaskFilters", () => {
  it("ignores sort and page but detects search and facets", () => {
    expect(hasActiveTaskFilters({ ...DEFAULT_TASK_FILTERS, sort: "title_asc", page: 3 })).toBe(
      false,
    );
    expect(hasActiveTaskFilters({ ...DEFAULT_TASK_FILTERS, search: " " })).toBe(false);
    expect(hasActiveTaskFilters({ ...DEFAULT_TASK_FILTERS, search: "api" })).toBe(true);
    expect(hasActiveTaskFilters({ ...DEFAULT_TASK_FILTERS, status: "DONE" })).toBe(true);
    expect(hasActiveTaskFilters({ ...DEFAULT_TASK_FILTERS, priority: "LOW" })).toBe(true);
    expect(hasActiveTaskFilters({ ...DEFAULT_TASK_FILTERS, assigneeId: "u1" })).toBe(true);
  });
});

describe("getTaskPermissions", () => {
  const task = { creatorId: "creator", assigneeId: "assignee" };

  it("gives admins full access", () => {
    expect(getTaskPermissions(task, { id: "someone", role: "ADMIN" })).toEqual({
      canEdit: true,
      canChangeStatus: true,
      canDelete: true,
    });
  });

  it("lets the creator edit, change status, and delete", () => {
    expect(getTaskPermissions(task, { id: "creator", role: "MEMBER" })).toEqual({
      canEdit: true,
      canChangeStatus: true,
      canDelete: true,
    });
  });

  it("only lets an assignee change the status", () => {
    expect(getTaskPermissions(task, { id: "assignee", role: "MEMBER" })).toEqual({
      canEdit: false,
      canChangeStatus: true,
      canDelete: false,
    });
  });

  it("gives unrelated members no permissions", () => {
    expect(getTaskPermissions(task, { id: "other", role: "MEMBER" })).toEqual({
      canEdit: false,
      canChangeStatus: false,
      canDelete: false,
    });
  });
});

describe("date helpers", () => {
  it("round-trips a date input value", () => {
    const iso = fromDateInputValue("2026-12-20");
    expect(iso).not.toBeNull();
    expect(toDateInputValue(iso)).toBe("2026-12-20");
    expect(toDateInputValue(null)).toBe("");
    expect(toDateInputValue("not-a-date")).toBe("");
    expect(fromDateInputValue("")).toBeNull();
    expect(fromDateInputValue("20-12-2026")).toBeNull();
  });

  it("flags overdue active tasks only before today", () => {
    const now = new Date(2026, 11, 16, 9, 0, 0);
    const yesterday = new Date(2026, 11, 15, 12, 0, 0).toISOString();
    const laterToday = new Date(2026, 11, 16, 12, 0, 0).toISOString();
    const tomorrow = new Date(2026, 11, 17, 12, 0, 0).toISOString();

    expect(isOverdue(yesterday, "TODO", now)).toBe(true);
    expect(isOverdue(yesterday, "DONE", now)).toBe(false);
    expect(isOverdue(laterToday, "IN_PROGRESS", now)).toBe(false);
    expect(isOverdue(tomorrow, "IN_PROGRESS", now)).toBe(false);
    expect(isOverdue(null, "TODO", now)).toBe(false);
  });
});

describe("buildCommentQuery", () => {
  it("includes pagination, sort, and optional search", () => {
    const params = new URLSearchParams(
      buildCommentQuery({ page: 2, search: "  deploy ", sortOrder: "desc" }),
    );
    expect(params.get("page")).toBe("2");
    expect(params.get("limit")).toBe("20");
    expect(params.get("search")).toBe("deploy");
    expect(params.get("sortOrder")).toBe("desc");

    const empty = new URLSearchParams(
      buildCommentQuery({ page: 1, search: "  ", sortOrder: "asc" }),
    );
    expect(empty.has("search")).toBe(false);
    expect(empty.get("sortOrder")).toBe("asc");
  });
});
