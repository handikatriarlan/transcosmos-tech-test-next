import { Activity } from "react";
import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UserProvider } from "./user-context";
import { PageViewTracker, resetPageViewTracking } from "./page-view-tracker";
import type { User } from "@/lib/types";

let mockPathname = "/tasks";
const trackEventMock = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

vi.mock("@/lib/tracker", () => ({
  trackEvent: (...args: unknown[]) => trackEventMock(...args),
}));

const memberUser: User = {
  id: "u-member",
  name: "Riley Member",
  email: "riley@example.com",
  role: "MEMBER",
};

const adminUser: User = {
  id: "u-admin",
  name: "Avery Admin",
  email: "avery@example.com",
  role: "ADMIN",
};

describe("PageViewTracker", () => {
  beforeEach(() => {
    mockPathname = "/tasks";
    trackEventMock.mockReset();
    resetPageViewTracking();
  });

  it("tracks initial page_view, dedupes identical key, and tracks path/user switches", () => {
    const { rerender } = render(
      <UserProvider user={memberUser}>
        <PageViewTracker />
      </UserProvider>,
    );

    expect(trackEventMock).toHaveBeenCalledTimes(1);
    expect(trackEventMock).toHaveBeenLastCalledWith("page_view", { page: "/tasks" });

    rerender(
      <UserProvider user={memberUser}>
        <PageViewTracker />
      </UserProvider>,
    );
    expect(trackEventMock).toHaveBeenCalledTimes(1);

    mockPathname = "/events";
    rerender(
      <UserProvider user={memberUser}>
        <PageViewTracker />
      </UserProvider>,
    );
    expect(trackEventMock).toHaveBeenCalledTimes(2);
    expect(trackEventMock).toHaveBeenLastCalledWith("page_view", { page: "/events" });

    rerender(
      <UserProvider user={adminUser}>
        <PageViewTracker />
      </UserProvider>,
    );
    expect(trackEventMock).toHaveBeenCalledTimes(3);
    expect(trackEventMock).toHaveBeenLastCalledWith("page_view", { page: "/events" });
  });

  it("re-tracks the same path for the same user after resetPageViewTracking and Activity restore", () => {
    const { rerender } = render(
      <Activity mode="visible">
        <UserProvider user={memberUser}>
          <PageViewTracker />
        </UserProvider>
      </Activity>,
    );

    expect(trackEventMock).toHaveBeenCalledTimes(1);

    resetPageViewTracking();
    rerender(
      <Activity mode="hidden">
        <UserProvider user={memberUser}>
          <PageViewTracker />
        </UserProvider>
      </Activity>,
    );
    rerender(
      <Activity mode="visible">
        <UserProvider user={memberUser}>
          <PageViewTracker />
        </UserProvider>
      </Activity>,
    );

    expect(trackEventMock).toHaveBeenCalledTimes(2);
    expect(trackEventMock).toHaveBeenLastCalledWith("page_view", { page: "/tasks" });
  });
});
