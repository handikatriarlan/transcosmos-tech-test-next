import { afterEach, describe, expect, it, vi } from "vitest";
import { API_BASE_URL } from "./config";
import { buildEventPayload, trackEvent, waitForPendingPageView } from "./tracker";

describe("buildEventPayload", () => {
  it("builds a valid payload using the current path and time", () => {
    window.history.replaceState({}, "", "/tasks");
    const occurredAt = new Date("2026-12-16T10:00:00.000Z");
    const payload = buildEventPayload(
      "task_search",
      { query: "launch", count: 3, active: true, note: null },
      { occurredAt },
    );
    expect(payload).toEqual({
      eventName: "task_search",
      page: "/tasks",
      metadata: { query: "launch", count: 3, active: true, note: null },
      occurredAt: "2026-12-16T10:00:00.000Z",
    });
    window.history.replaceState({}, "", "/");
  });

  it("normalizes page paths and drops unsupported or oversized metadata", () => {
    const longValue = "x".repeat(600);
    const metadata = Object.fromEntries([
      ...["a", "b", "c", "d", "e"].map((key) => [key, "y".repeat(480)] as const),
      ["long", longValue],
      ["bad", Number.NaN as unknown as number],
    ]);
    const payload = buildEventPayload("page_view", metadata, { page: "tasks/42" });
    expect(payload.page).toBe("/tasks/42");
    expect(Object.keys(payload.metadata).length).toBeLessThanOrEqual(4);
    expect(JSON.stringify(payload.metadata).length).toBeLessThanOrEqual(2048);
    expect(JSON.stringify(payload.metadata)).not.toContain("NaN");
  });
});

describe("trackEvent", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState({}, "", "/");
  });

  it("posts the event with keepalive and credentials", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    window.history.replaceState({}, "", "/tasks/abc");

    await expect(
      trackEvent("task_created", { taskId: "abc" }, { occurredAt: new Date("2026-12-16T10:00:00.000Z") }),
    ).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${API_BASE_URL}/events`);
    expect(init).toMatchObject({
      method: "POST",
      credentials: "include",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
    });
    expect(JSON.parse(init.body as string)).toEqual({
      eventName: "task_created",
      page: "/tasks/abc",
      metadata: { taskId: "abc" },
      occurredAt: "2026-12-16T10:00:00.000Z",
    });
  });

  it("resolves cleanly and swallows network failures without throwing", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("offline"));
    vi.stubGlobal("fetch", fetchMock);
    await expect(trackEvent("page_view")).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("waitForPendingPageView", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("resolves immediately when no page_view request is pending", async () => {
    await expect(waitForPendingPageView()).resolves.toBeUndefined();
  });

  it("waits for an in-flight page_view request to finish", async () => {
    let resolveFetch!: (value: Response) => void;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const trackingPromise = trackEvent("page_view", { page: "/events" });
    let waited = false;
    const waitPromise = waitForPendingPageView(500).then(() => {
      waited = true;
    });

    await Promise.resolve();
    expect(waited).toBe(false);

    resolveFetch(new Response(null, { status: 201 }));
    await waitPromise;
    await trackingPromise;
    expect(waited).toBe(true);
  });

  it("times out if a pending page_view takes longer than timeoutMs", async () => {
    vi.useFakeTimers();
    let resolveFetch!: (value: Response) => void;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const trackingPromise = trackEvent("page_view", { page: "/events" });
    let resolved = false;
    const waitPromise = waitForPendingPageView(250).then(() => {
      resolved = true;
    });

    await vi.advanceTimersByTimeAsync(249);
    expect(resolved).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await waitPromise;
    expect(resolved).toBe(true);

    resolveFetch(new Response(null, { status: 201 }));
    await trackingPromise;
  });
});
