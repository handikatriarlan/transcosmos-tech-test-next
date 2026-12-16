"use client";

import { Fragment } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { EVENT_LABELS } from "@/lib/events";
import { formatDateTime, formatRole } from "@/lib/format";
import type { TrackedEvent, User } from "@/lib/types";

interface EventListProps {
  events: TrackedEvent[];
  usersById: Map<string, User>;
  expandedId: string | null;
  onToggle: (id: string) => void;
}

function EventDetails({ event, id }: { event: TrackedEvent; id: string }) {
  return (
    <div id={id} className="space-y-3">
      <dl className="grid gap-2 text-xs sm:grid-cols-2">
        <div>
          <dt className="text-muted">Event ID</dt>
          <dd className="mt-0.5 break-all font-mono text-ink-soft">{event.id}</dd>
        </div>
        <div>
          <dt className="text-muted">User ID</dt>
          <dd className="mt-0.5 break-all font-mono text-ink-soft">{event.userId}</dd>
        </div>
        <div>
          <dt className="text-muted">Occurred at</dt>
          <dd className="mt-0.5 break-all font-mono text-ink-soft">{event.occurredAt}</dd>
        </div>
        <div>
          <dt className="text-muted">Received at</dt>
          <dd className="mt-0.5 break-all font-mono text-ink-soft">{event.receivedAt}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-muted">User agent</dt>
          <dd className="mt-0.5 break-all text-ink-soft">{event.userAgent ?? "Not recorded"}</dd>
        </div>
      </dl>
      <div>
        <p className="text-xs text-muted">Metadata</p>
        <pre className="mt-1 max-h-64 overflow-auto rounded-control border border-line bg-surface-muted p-3 font-mono text-xs leading-relaxed text-ink-soft">
          {JSON.stringify(event.metadata, null, 2)}
        </pre>
      </div>
    </div>
  );
}

function userSummary(event: TrackedEvent, usersById: Map<string, User>): string {
  const user = usersById.get(event.userId);
  return user ? user.name : "Unknown user";
}

export function EventList({ events, usersById, expandedId, onToggle }: EventListProps) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-card border border-line bg-surface xl:block">
        <table className="w-full table-fixed border-collapse text-left">
          <caption className="sr-only">Event log</caption>
          <thead>
            <tr className="border-b border-line bg-surface-muted/70">
              <th scope="col" className="w-[22%] px-4 py-3 text-xs font-medium text-muted">
                Event
              </th>
              <th scope="col" className="w-[20%] px-3 py-3 text-xs font-medium text-muted">
                User
              </th>
              <th scope="col" className="w-[16%] px-3 py-3 text-xs font-medium text-muted">
                Page
              </th>
              <th scope="col" className="w-[22%] px-3 py-3 text-xs font-medium text-muted">
                Occurred
              </th>
              <th scope="col" className="w-[20%] px-3 py-3 text-right text-xs font-medium text-muted">
                Details
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {events.map((event) => {
              const expanded = expandedId === event.id;
              const detailsId = `event-desktop-details-${event.id}`;
              return (
                <Fragment key={event.id}>
                  <tr className="align-top">
                    <td className="px-4 py-3.5">
                      <p className="text-sm font-medium text-ink">{EVENT_LABELS[event.eventName]}</p>
                      <p className="mt-0.5 truncate font-mono text-xs text-muted">
                        {event.eventName}
                      </p>
                    </td>
                    <td className="px-3 py-3.5">
                      <p className="truncate text-sm text-ink-soft">
                        {userSummary(event, usersById)}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {formatRole(event.role)} ·{" "}
                        <span className="font-mono">{event.userId.slice(0, 8)}</span>
                      </p>
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className="block truncate font-mono text-xs text-ink-soft"
                        title={event.page}
                      >
                        {event.page}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <time
                        dateTime={event.occurredAt}
                        className="text-sm tabular-nums text-ink-soft"
                      >
                        {formatDateTime(event.occurredAt)}
                      </time>
                    </td>
                    <td className="px-3 py-3.5 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onToggle(event.id)}
                        aria-expanded={expanded}
                        aria-controls={detailsId}
                      >
                        {expanded ? "Hide" : "View"} details
                        <ChevronDown
                          aria-hidden="true"
                          className={cn(
                            "size-4 transition-transform duration-150",
                            expanded && "rotate-180",
                          )}
                        />
                      </Button>
                    </td>
                  </tr>
                  {expanded && (
                    <tr className="bg-surface-muted/60">
                      <td colSpan={5} className="px-4 pb-4 pt-2">
                        <EventDetails event={event} id={detailsId} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul aria-label="Event log" className="space-y-3 xl:hidden">
        {events.map((event) => {
          const expanded = expandedId === event.id;
          const detailsId = `event-mobile-details-${event.id}`;
          return (
            <li key={event.id} className="rounded-card border border-line bg-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{EVENT_LABELS[event.eventName]}</p>
                  <p className="mt-0.5 truncate font-mono text-xs text-muted">
                    {event.eventName}
                  </p>
                </div>
                <time
                  dateTime={event.occurredAt}
                  className="shrink-0 text-xs tabular-nums text-muted"
                >
                  {formatDateTime(event.occurredAt)}
                </time>
              </div>

              <dl className="mt-3 space-y-1.5 text-xs">
                <div className="flex gap-2">
                  <dt className="shrink-0 text-muted">User</dt>
                  <dd className="min-w-0 truncate text-ink-soft">
                    {userSummary(event, usersById)} · {formatRole(event.role)}
                  </dd>
                </div>
                <div className="flex gap-2">
                  <dt className="shrink-0 text-muted">Page</dt>
                  <dd className="min-w-0 truncate font-mono text-ink-soft" title={event.page}>
                    {event.page}
                  </dd>
                </div>
              </dl>

              <div className="mt-3 border-t border-line pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-3"
                  onClick={() => onToggle(event.id)}
                  aria-expanded={expanded}
                  aria-controls={detailsId}
                >
                  {expanded ? "Hide" : "View"} details
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      "size-4 transition-transform duration-150",
                      expanded && "rotate-180",
                    )}
                  />
                </Button>
                {expanded && (
                  <div className="mt-2">
                    <EventDetails event={event} id={detailsId} />
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
