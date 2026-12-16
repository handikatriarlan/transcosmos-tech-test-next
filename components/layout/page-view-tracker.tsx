"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/lib/tracker";
import { useCurrentUser } from "./user-context";

let lastTrackedKey: string | null = null;

export function resetPageViewTracking(): void {
  lastTrackedKey = null;
}

export function PageViewTracker() {
  const pathname = usePathname();
  const user = useCurrentUser();

  useEffect(() => {
    if (!pathname) return;
    const key = `${user.id}:${pathname}`;
    if (lastTrackedKey === key) return;
    lastTrackedKey = key;
    void trackEvent("page_view", { page: pathname });
  }, [pathname, user.id]);

  return null;
}
