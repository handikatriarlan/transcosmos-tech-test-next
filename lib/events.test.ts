import { describe, expect, it } from "vitest";
import {
  DEFAULT_EVENT_FILTERS,
  buildEventQuery,
  buildEventSummaryQuery,
  hasActiveEventFilters,
  isInvalidDateRange,
} from "./events";

describe("event filter helpers", () => {
  it("detects invalid and valid date ranges", () => {
    expect(isInvalidDateRange("2026-12-20", "2026-12-10")).toBe(true);
    expect(isInvalidDateRange("2026-12-10", "2026-12-10")).toBe(false);
    expect(isInvalidDateRange("2026-12-10", "2026-12-20")).toBe(false);
    expect(isInvalidDateRange("", "2026-12-20")).toBe(false);
    expect(isInvalidDateRange("2026-12-10", "")).toBe(false);
  });

  it("knows when filters are active", () => {
    expect(hasActiveEventFilters(DEFAULT_EVENT_FILTERS)).toBe(false);
    expect(hasActiveEventFilters({ ...DEFAULT_EVENT_FILTERS, eventName: "test_event" })).toBe(
      true,
    );
    expect(hasActiveEventFilters({ ...DEFAULT_EVENT_FILTERS, userId: "u-1" })).toBe(true);
    expect(hasActiveEventFilters({ ...DEFAULT_EVENT_FILTERS, sortOrder: "asc" })).toBe(true);
    expect(hasActiveEventFilters({ ...DEFAULT_EVENT_FILTERS, from: "2026-12-01" })).toBe(true);
    expect(hasActiveEventFilters({ ...DEFAULT_EVENT_FILTERS, to: "2026-12-16" })).toBe(true);
  });

  it("builds the default list query", () => {
    const params = new URLSearchParams(buildEventQuery(DEFAULT_EVENT_FILTERS));
    expect(params.get("page")).toBe("1");
    expect(params.get("limit")).toBe("20");
    expect(params.get("sortOrder")).toBe("desc");
    expect(params.has("eventName")).toBe(false);
    expect(params.has("userId")).toBe(false);
    expect(params.has("from")).toBe(false);
    expect(params.has("to")).toBe(false);
  });

  it("converts date inputs to inclusive local day boundaries", () => {
    const query = buildEventQuery({
      eventName: "task_created",
      userId: "u-admin",
      from: "2026-12-01",
      to: "2026-12-16",
      page: 2,
      sortOrder: "asc",
    });
    const params = new URLSearchParams(query);
    expect(params.get("eventName")).toBe("task_created");
    expect(params.get("userId")).toBe("u-admin");
    expect(params.get("from")).toBe(new Date(2026, 11, 1, 0, 0, 0, 0).toISOString());
    expect(params.get("to")).toBe(new Date(2026, 11, 16, 23, 59, 59, 999).toISOString());
    expect(params.get("page")).toBe("2");
    expect(params.get("limit")).toBe("20");
    expect(params.get("sortOrder")).toBe("asc");
  });

  it("omits pagination from the summary query and drops invalid dates", () => {
    expect(buildEventSummaryQuery(DEFAULT_EVENT_FILTERS)).toBe("");
    const params = new URLSearchParams(
      buildEventSummaryQuery({
        eventName: "page_view",
        userId: "u-member",
        from: "not-a-date",
        to: "2026-12-16",
      }),
    );
    expect(params.get("eventName")).toBe("page_view");
    expect(params.get("userId")).toBe("u-member");
    expect(params.has("from")).toBe(false);
    expect(params.get("to")).toBe(new Date(2026, 11, 16, 23, 59, 59, 999).toISOString());
    expect(params.has("page")).toBe(false);
    expect(params.has("limit")).toBe(false);
    expect(params.has("sortOrder")).toBe(false);
  });
});
