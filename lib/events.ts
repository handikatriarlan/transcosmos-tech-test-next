import type { EventName, SortOrder } from "./types";

export const EVENT_NAMES: EventName[] = [
  "user_registered",
  "user_logged_in",
  "user_logged_out",
  "page_view",
  "task_search",
  "task_created",
  "task_updated",
  "task_status_changed",
  "task_deleted",
  "comment_created",
  "test_event",
];

export const EVENT_LABELS: Record<EventName, string> = {
  user_registered: "User registered",
  user_logged_in: "User signed in",
  user_logged_out: "User signed out",
  page_view: "Page view",
  task_search: "Task search",
  task_created: "Task created",
  task_updated: "Task updated",
  task_status_changed: "Task status changed",
  task_deleted: "Task deleted",
  comment_created: "Comment added",
  test_event: "Test event",
};

export const EVENTS_PAGE_SIZE = 20;

export interface EventFilters {
  eventName: EventName | "";
  userId: string;
  from: string;
  to: string;
  page: number;
  sortOrder: SortOrder;
}

export const DEFAULT_EVENT_FILTERS: EventFilters = {
  eventName: "",
  userId: "",
  from: "",
  to: "",
  page: 1,
  sortOrder: "desc",
};

const DATE_INPUT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function boundaryIso(date: string, endOfDay: boolean): string | null {
  const match = DATE_INPUT_PATTERN.exec(date);
  if (!match) return null;
  const parsed = endOfDay
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 23, 59, 59, 999)
    : new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 0, 0, 0, 0);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function isInvalidDateRange(from: string, to: string): boolean {
  return Boolean(from && to && from > to);
}

export function hasActiveEventFilters(
  filters: Pick<EventFilters, "eventName" | "from" | "to"> &
    Partial<Pick<EventFilters, "userId" | "sortOrder">>,
): boolean {
  return Boolean(
    filters.eventName ||
      filters.userId ||
      filters.from ||
      filters.to ||
      (filters.sortOrder && filters.sortOrder !== DEFAULT_EVENT_FILTERS.sortOrder),
  );
}

export function buildEventFilterParams(
  filters: Pick<EventFilters, "eventName" | "from" | "to"> & { userId?: string },
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.eventName) params.set("eventName", filters.eventName);
  if (filters.userId) params.set("userId", filters.userId);
  const fromIso = boundaryIso(filters.from, false);
  if (fromIso) params.set("from", fromIso);
  const toIso = boundaryIso(filters.to, true);
  if (toIso) params.set("to", toIso);
  return params;
}

export function buildEventQuery(filters: EventFilters): string {
  const params = buildEventFilterParams(filters);
  params.set("page", String(Math.max(1, Math.floor(filters.page) || 1)));
  params.set("limit", String(EVENTS_PAGE_SIZE));
  params.set("sortOrder", filters.sortOrder);
  return params.toString();
}

export function buildEventSummaryQuery(
  filters: Pick<EventFilters, "eventName" | "from" | "to"> & { userId?: string },
): string {
  return buildEventFilterParams(filters).toString();
}
