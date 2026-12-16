import type {
  SortOrder,
  Task,
  TaskPriority,
  TaskSortField,
  TaskStatus,
  User,
} from "./types";

export const TASK_STATUSES: TaskStatus[] = ["TODO", "IN_PROGRESS", "DONE"];
export const TASK_PRIORITIES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH"];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  DONE: "Done",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

export const TASKS_PAGE_SIZE = 10;
export const COMMENTS_PAGE_SIZE = 20;

export interface TaskSortOption {
  value: string;
  label: string;
  sortBy: TaskSortField;
  sortOrder: SortOrder;
}

export const TASK_SORT_OPTIONS: TaskSortOption[] = [
  { value: "updated_desc", label: "Recently updated", sortBy: "updatedAt", sortOrder: "desc" },
  { value: "created_desc", label: "Newest first", sortBy: "createdAt", sortOrder: "desc" },
  { value: "due_asc", label: "Due soonest", sortBy: "dueDate", sortOrder: "asc" },
  { value: "priority_desc", label: "Highest priority", sortBy: "priority", sortOrder: "desc" },
  { value: "title_asc", label: "Title A to Z", sortBy: "title", sortOrder: "asc" },
];

export interface TaskFilters {
  search: string;
  status: TaskStatus | "";
  priority: TaskPriority | "";
  assigneeId: string;
  sort: string;
  page: number;
}

export const DEFAULT_TASK_FILTERS: TaskFilters = {
  search: "",
  status: "",
  priority: "",
  assigneeId: "",
  sort: "updated_desc",
  page: 1,
};

export function resolveSortOption(value: string): TaskSortOption {
  return TASK_SORT_OPTIONS.find((option) => option.value === value) ?? TASK_SORT_OPTIONS[0];
}

export function buildTaskQuery(filters: TaskFilters): string {
  const params = new URLSearchParams();
  const sortOption = resolveSortOption(filters.sort);
  params.set("page", String(Math.max(1, Math.floor(filters.page) || 1)));
  params.set("limit", String(TASKS_PAGE_SIZE));
  const search = filters.search.trim();
  if (search) params.set("search", search);
  if (filters.status) params.set("status", filters.status);
  if (filters.priority) params.set("priority", filters.priority);
  if (filters.assigneeId) params.set("assigneeId", filters.assigneeId);
  params.set("sortBy", sortOption.sortBy);
  params.set("sortOrder", sortOption.sortOrder);
  return params.toString();
}

export function hasActiveTaskFilters(filters: TaskFilters): boolean {
  return Boolean(
    filters.search.trim() || filters.status || filters.priority || filters.assigneeId,
  );
}

export interface TaskPermissions {
  canEdit: boolean;
  canChangeStatus: boolean;
  canDelete: boolean;
}

export function getTaskPermissions(
  task: Pick<Task, "creatorId" | "assigneeId">,
  user: Pick<User, "id" | "role">,
): TaskPermissions {
  const isAdmin = user.role === "ADMIN";
  const isCreator = task.creatorId === user.id;
  const isAssignee = task.assigneeId === user.id;
  return {
    canEdit: isAdmin || isCreator,
    canChangeStatus: isAdmin || isCreator || isAssignee,
    canDelete: isAdmin || isCreator,
  };
}

export function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromDateInputValue(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function isOverdue(
  dueDate: string | null,
  status: TaskStatus,
  now: Date = new Date(),
): boolean {
  if (!dueDate || status === "DONE") return false;
  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) return false;
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return dueDay < today;
}

export interface CommentFilters {
  page: number;
  search: string;
  sortOrder: SortOrder;
}

export const DEFAULT_COMMENT_FILTERS: CommentFilters = {
  page: 1,
  search: "",
  sortOrder: "asc",
};

export function buildCommentQuery(filters: CommentFilters): string {
  const params = new URLSearchParams();
  params.set("page", String(Math.max(1, Math.floor(filters.page) || 1)));
  params.set("limit", String(COMMENTS_PAGE_SIZE));
  const search = filters.search.trim();
  if (search) params.set("search", search);
  params.set("sortOrder", filters.sortOrder);
  return params.toString();
}
