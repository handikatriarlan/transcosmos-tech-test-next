import { resetPageViewTracking } from "@/components/layout/page-view-tracker";
import { API_BASE_URL } from "./config";

export class ApiError extends Error {
  readonly status: number;
  readonly messages: string[];

  constructor(status: number, messages: string[], message = messages[0] ?? "Request failed") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.messages = messages;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "Something went wrong. Please try again.";
}

function extractMessages(payload: unknown, fallback: string): string[] {
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    const source = record.message ?? record.error;
    if (typeof source === "string" && source.trim()) return [source.trim()];
    if (Array.isArray(source)) {
      const messages = source
        .map((item) => (typeof item === "string" ? item : null))
        .filter((item): item is string => Boolean(item && item.trim()));
      if (messages.length > 0) return messages;
    }
    if (record.errors && typeof record.errors === "object") {
      const messages = Object.values(record.errors as Record<string, unknown>)
        .flatMap((value) => (Array.isArray(value) ? value : [value]))
        .filter((value): value is string => typeof value === "string" && value.trim().length > 0);
      if (messages.length > 0) return messages;
    }
  }
  return [fallback];
}

const AUTH_PATHS = new Set(["/auth/login", "/auth/register", "/auth/logout", "/auth/me"]);

export async function apiFetch<T>(
  path: string,
  { body, headers, ...init }: ApiRequestOptions = {},
): Promise<T> {
  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "application/json");
  if (body !== undefined) {
    requestHeaders.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: "include",
      cache: "no-store",
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, ["Unable to reach the server. Check your connection and try again."]);
  }

  if (response.status === 204) return undefined as T;

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload: unknown = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    if (response.status === 401 && typeof window !== "undefined") {
      const endpointPath = path.split("?")[0];
      const currentPath = window.location.pathname;
      if (!AUTH_PATHS.has(endpointPath) && currentPath !== "/login" && currentPath !== "/register") {
        resetPageViewTracking();
        try {
          // Non-React fetch helper: force a full navigation to clear stale client state on 401.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign("/login");
        } catch {
          // Ignore navigation errors in test environments without full navigation (e.g., jsdom).
        }
      }
    }
    const fallback = `Request failed with status ${response.status}`;
    const messages = extractMessages(payload, fallback);
    throw new ApiError(response.status, messages, messages[0]);
  }

  return payload as T;
}

export const api = {
  get: <T>(path: string, init?: Omit<ApiRequestOptions, "body" | "method">) =>
    apiFetch<T>(path, { ...init, method: "GET" }),
  post: <T>(path: string, body: unknown) => apiFetch<T>(path, { method: "POST", body }),
  patch: <T>(path: string, body: unknown) => apiFetch<T>(path, { method: "PATCH", body }),
  delete: <T = void>(path: string) => apiFetch<T>(path, { method: "DELETE" }),
};
