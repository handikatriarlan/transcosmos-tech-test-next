import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/toast";
import { UserProvider } from "@/components/layout/user-context";
import { api } from "@/lib/api";
import type { EventName, EventSummary, Paginated, TrackedEvent, User } from "@/lib/types";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/use-users", () => ({
  useUsers: () => ({
    status: "ready",
    users: [
      { id: "u-admin", name: "Avery Admin", email: "avery@example.com", role: "ADMIN" },
      { id: "u-member", name: "Riley Member", email: "riley@example.com", role: "MEMBER" },
    ],
    reload: vi.fn(),
  }),
}));

import { EventsDashboard } from "./events-dashboard";

const admin: User = {
  id: "u-admin",
  name: "Avery Admin",
  email: "avery@example.com",
  role: "ADMIN",
};
const member: User = {
  id: "u-member",
  name: "Riley Member",
  email: "riley@example.com",
  role: "MEMBER",
};

const eventNames: EventName[] = [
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

function makeSummary(): EventSummary {
  const byEventName = Object.fromEntries(eventNames.map((name) => [name, 0])) as Record<
    EventName,
    number
  >;
  byEventName.page_view = 2;
  byEventName.task_created = 1;
  return { total: 3, byEventName };
}

const event: TrackedEvent = {
  id: "e1",
  eventName: "page_view",
  userId: "u-member",
  role: "MEMBER",
  page: "/tasks",
  metadata: { path: "/tasks", durationMs: 12 },
  userAgent: "vitest-agent",
  occurredAt: "2026-12-16T10:00:00.000Z",
  receivedAt: "2026-12-16T10:00:01.000Z",
};

function makeList(): Paginated<TrackedEvent> {
  return {
    data: [event],
    meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
  };
}

function mockGet() {
  return vi.spyOn(api, "get").mockImplementation((path: string) => {
    if (path.startsWith("/events/summary")) return Promise.resolve(makeSummary() as never);
    if (path.startsWith("/events")) return Promise.resolve(makeList() as never);
    return Promise.reject(new Error(`Unexpected path: ${path}`));
  });
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("EventsDashboard", () => {
  it("shows a forbidden view to members without fetching events", () => {
    const getSpy = mockGet();
    render(
      <UserProvider user={member}>
        <EventsDashboard />
      </UserProvider>,
    );

    expect(screen.getByRole("heading", { name: "Admins only" })).toBeInTheDocument();
    expect(getSpy).not.toHaveBeenCalled();
  });

  it("renders totals, event rows, and expanded metadata for admins", async () => {
    mockGet();
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <UserProvider user={admin}>
          <EventsDashboard />
        </UserProvider>
      </ToastProvider>,
    );

    const table = await screen.findByRole("table", { name: "Event log" });
    expect(await within(table).findByText("Riley Member")).toBeInTheDocument();
    expect(within(table).getByText("Page view")).toBeInTheDocument();
    const totals = screen.getByRole("region", { name: "Event totals" });
    expect(within(totals).getByText("All events")).toBeInTheDocument();
    expect(within(totals).getByText("3")).toBeInTheDocument();

    await user.click(within(table).getByRole("button", { name: /View details/ }));
    const metadataBlock = within(table).getByText(/"durationMs": 12/);
    expect(metadataBlock).toBeInTheDocument();
    expect(within(table).getByText("vitest-agent")).toBeInTheDocument();
    expect(within(table).getByRole("button", { name: /Hide details/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("sends a test event from the dashboard", async () => {
    mockGet();
    const postSpy = vi
      .spyOn(api, "post")
      .mockResolvedValue({ ...event, id: "e-test", eventName: "test_event" });
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <UserProvider user={admin}>
          <EventsDashboard />
        </UserProvider>
      </ToastProvider>,
    );

    await screen.findByRole("table", { name: "Event log" });
    await user.click(screen.getByRole("button", { name: "Send test event" }));

    await waitFor(() => expect(postSpy).toHaveBeenCalledTimes(1));
    const [path, body] = postSpy.mock.calls[0] as [string, { eventName: string; page: string }];
    expect(path).toBe("/events");
    expect(body.eventName).toBe("test_event");
    expect(body.page.startsWith("/")).toBe(true);
    expect(await screen.findByText("Test event sent")).toBeInTheDocument();
  });

  it("blocks fetching and explains an invalid date range", async () => {
    const getSpy = mockGet();
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <UserProvider user={admin}>
          <EventsDashboard />
        </UserProvider>
      </ToastProvider>,
    );

    await screen.findByRole("table", { name: "Event log" });

    await user.type(screen.getByLabelText("From"), "2026-12-20");
    await user.type(screen.getByLabelText("To"), "2026-12-10");

    expect(await screen.findByText("Fix the date range to load events")).toBeInTheDocument();
    expect(screen.getByText("Start date must be on or before end date.")).toBeInTheDocument();
    const invalidCalls = getSpy.mock.calls.filter(([path]) => {
      const query = path.split("?")[1] ?? "";
      const params = new URLSearchParams(query);
      const from = params.get("from");
      const to = params.get("to");
      return Boolean(from && to && from > to);
    });
    expect(invalidCalls).toHaveLength(0);
  });

  it("filters events and summary by userId and events by sortOrder, and resets filters", async () => {
    const getSpy = mockGet();
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <UserProvider user={admin}>
          <EventsDashboard />
        </UserProvider>
      </ToastProvider>,
    );

    await screen.findByRole("table", { name: "Event log" });

    await user.selectOptions(screen.getByLabelText("User"), "u-member");
    await waitFor(() => {
      const calls = getSpy.mock.calls.map(([path]) => path);
      expect(calls.some((p) => p.startsWith("/events/summary?") && p.includes("userId=u-member"))).toBe(true);
      expect(calls.some((p) => p.startsWith("/events?") && p.includes("userId=u-member") && p.includes("sortOrder=desc"))).toBe(true);
    });

    await user.selectOptions(screen.getByLabelText("Order"), "asc");
    await waitFor(() => {
      const calls = getSpy.mock.calls.map(([path]) => path);
      expect(calls.some((p) => p.startsWith("/events?") && p.includes("userId=u-member") && p.includes("sortOrder=asc"))).toBe(true);
    });

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByLabelText("User")).toHaveValue("");
    expect(screen.getByLabelText("Order")).toHaveValue("desc");
  });
});
