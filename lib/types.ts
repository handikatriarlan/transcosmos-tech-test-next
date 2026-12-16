export type UserRole = "ADMIN" | "MEMBER";

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";

export type TaskSortField = "createdAt" | "updatedAt" | "dueDate" | "priority" | "title";

export type SortOrder = "asc" | "desc";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  creatorId: string;
  assigneeId: string | null;
  createdAt: string;
  updatedAt: string;
  creator: User;
  assignee: User | null;
  commentCount: number;
}

export interface Comment {
  id: string;
  taskId: string;
  content: string;
  createdAt: string;
  author: User;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export type EventName =
  | "user_registered"
  | "user_logged_in"
  | "user_logged_out"
  | "page_view"
  | "task_search"
  | "task_created"
  | "task_updated"
  | "task_status_changed"
  | "task_deleted"
  | "comment_created"
  | "test_event";

export type EventScalar = string | number | boolean | null;

export type EventMetadataValue = EventScalar | EventScalar[];

export type EventMetadata = Record<string, EventMetadataValue>;

export interface TrackedEvent {
  id: string;
  eventName: EventName;
  userId: string;
  role: UserRole;
  page: string;
  metadata: EventMetadata;
  userAgent: string | null;
  occurredAt: string;
  receivedAt: string;
}

export interface EventSummary {
  total: number;
  byEventName: Record<EventName, number>;
}
