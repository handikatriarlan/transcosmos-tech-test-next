import { API_BASE_URL } from "./config";
import type { EventMetadata, EventMetadataValue, EventName, EventScalar } from "./types";

const MAX_KEY_LENGTH = 60;
const MAX_STRING_LENGTH = 500;
const MAX_METADATA_BYTES = 2048;
const MAX_ARRAY_ITEMS = 20;
const MAX_ENTRIES = 20;

function cleanScalar(value: unknown): EventScalar | undefined {
  if (value === null) return null;
  if (typeof value === "string") return value.length > MAX_STRING_LENGTH ? value.slice(0, MAX_STRING_LENGTH) : value;
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value === "boolean") return value;
  return undefined;
}

function sanitizeMetadata(metadata: EventMetadata | undefined): EventMetadata {
  if (!metadata) return {};
  const entries: Array<[string, EventMetadataValue]> = [];
  for (const [rawKey, rawValue] of Object.entries(metadata)) {
    if (entries.length >= MAX_ENTRIES) break;
    const key = rawKey.trim().slice(0, MAX_KEY_LENGTH);
    if (!key) continue;
    if (Array.isArray(rawValue)) {
      const items = rawValue
        .slice(0, MAX_ARRAY_ITEMS)
        .map(cleanScalar)
        .filter((item): item is EventScalar => item !== undefined);
      entries.push([key, items]);
      continue;
    }
    const scalar = cleanScalar(rawValue);
    if (scalar !== undefined) entries.push([key, scalar]);
  }
  for (;;) {
    const result = Object.fromEntries(entries) as EventMetadata;
    if (entries.length === 0 || JSON.stringify(result).length <= MAX_METADATA_BYTES) {
      return result;
    }
    entries.pop();
  }
}

export interface TrackEventOptions {
  page?: string;
  occurredAt?: Date;
}

export function buildEventPayload(
  eventName: EventName,
  metadata?: EventMetadata,
  options: TrackEventOptions = {},
): {
  eventName: EventName;
  page: string;
  metadata: EventMetadata;
  occurredAt: string;
} {
  const rawPage = options.page ?? (typeof window !== "undefined" ? window.location.pathname : "/");
  const page = rawPage.startsWith("/") ? rawPage : `/${rawPage}`;
  return {
    eventName,
    page: page.slice(0, 255),
    metadata: sanitizeMetadata(metadata),
    occurredAt: (options.occurredAt ?? new Date()).toISOString(),
  };
}

let pendingPageView: Promise<void> | null = null;

export function waitForPendingPageView(timeoutMs = 250): Promise<void> {
  const current = pendingPageView;
  if (!current) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, timeoutMs);
    void current.finally(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}

export async function trackEvent(
  eventName: EventName,
  metadata?: EventMetadata,
  options?: TrackEventOptions,
): Promise<void> {
  if (typeof window === "undefined") return;
  const payload = buildEventPayload(eventName, metadata, options);
  const request = (async () => {
    try {
      await fetch(`${API_BASE_URL}/events`, {
        method: "POST",
        credentials: "include",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      // Analytics is best-effort; failed events must never interrupt the UI.
    }
  })();
  if (eventName === "page_view") {
    pendingPageView = request;
    void request.finally(() => {
      if (pendingPageView === request) {
        pendingPageView = null;
      }
    });
  }
  await request;
}
