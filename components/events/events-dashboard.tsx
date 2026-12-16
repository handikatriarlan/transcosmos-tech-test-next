"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CircleAlert, Inbox, LockKeyhole, RefreshCw, Send, X } from "lucide-react";
import { useCurrentUser } from "@/components/layout/user-context";
import { Button, buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { api, getErrorMessage } from "@/lib/api";
import {
  DEFAULT_EVENT_FILTERS,
  EVENT_LABELS,
  EVENT_NAMES,
  EVENTS_PAGE_SIZE,
  buildEventQuery,
  buildEventSummaryQuery,
  hasActiveEventFilters,
  isInvalidDateRange,
  type EventFilters,
} from "@/lib/events";
import { formatCount } from "@/lib/format";
import { buildEventPayload, waitForPendingPageView } from "@/lib/tracker";
import type {
  EventName,
  EventSummary,
  Paginated,
  PaginationMeta,
  SortOrder,
  TrackedEvent,
  User,
} from "@/lib/types";
import { useUsers } from "@/lib/use-users";
import { EventList } from "./event-list";
import { EventSummary as EventSummaryCards } from "./event-summary";

const EMPTY_META: PaginationMeta = {
  page: 1,
  limit: EVENTS_PAGE_SIZE,
  total: 0,
  totalPages: 0,
};

interface SummaryState {
  key: string;
  summary: EventSummary | null;
  error: string | null;
}

interface EventsState {
  key: string;
  events: TrackedEvent[];
  meta: PaginationMeta;
  error: string | null;
}

function EventListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading events" className="space-y-3">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className="rounded-card border border-line bg-surface p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ForbiddenView() {
  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <p className="text-sm text-muted">Insights</p>
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-[28px]">
          Event tracking
        </h1>
      </header>
      <EmptyState
        icon={LockKeyhole}
        title="Admins only"
        description="Event tracking is limited to workspace admins. Your member account can continue working on tasks."
        action={
          <Link href="/tasks" className={buttonStyles({ variant: "secondary", size: "sm" })}>
            Go to tasks
          </Link>
        }
      />
    </div>
  );
}

function AdminEvents() {
  const toast = useToast();
  const usersState = useUsers();
  const [filters, setFilters] = useState<EventFilters>(DEFAULT_EVENT_FILTERS);
  const [reloadToken, setReloadToken] = useState(0);
  const [summaryState, setSummaryState] = useState<SummaryState | null>(null);
  const [eventsState, setEventsState] = useState<EventsState | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [sendingTest, setSendingTest] = useState(false);

  const queryString = buildEventQuery(filters);
  const summaryQuery = buildEventSummaryQuery(filters);
  const listKey = `${queryString}#${reloadToken}`;
  const summaryKey = `${summaryQuery}#${reloadToken}`;
  const rangeInvalid = isInvalidDateRange(filters.from, filters.to);
  const filtersActive = hasActiveEventFilters(filters);

  const summaryCurrent = summaryState?.key === summaryKey ? summaryState : null;
  const eventsCurrent = eventsState?.key === listKey ? eventsState : null;

  useEffect(
    () => () => {
      setSendingTest(false);
    },
    [],
  );

  useEffect(() => {
    if (rangeInvalid) return;
    let active = true;
    const controller = new AbortController();
    async function loadSummary() {
      await waitForPendingPageView();
      if (!active || controller.signal.aborted) return;
      try {
        const summary = await api.get<EventSummary>(`/events/summary?${summaryQuery}`, {
          signal: controller.signal,
        });
        if (active) setSummaryState({ key: summaryKey, summary, error: null });
      } catch (error: unknown) {
        if (!active || controller.signal.aborted) return;
        setSummaryState({ key: summaryKey, summary: null, error: getErrorMessage(error) });
      }
    }
    void loadSummary();
    return () => {
      active = false;
      controller.abort();
    };
  }, [rangeInvalid, summaryQuery, summaryKey]);

  useEffect(() => {
    if (rangeInvalid) return;
    let active = true;
    const controller = new AbortController();
    async function loadEvents() {
      await waitForPendingPageView();
      if (!active || controller.signal.aborted) return;
      try {
        const response = await api.get<Paginated<TrackedEvent>>(`/events?${queryString}`, {
          signal: controller.signal,
        });
        if (active) {
          setEventsState({
            key: listKey,
            events: response.data,
            meta: response.meta,
            error: null,
          });
        }
      } catch (error: unknown) {
        if (!active || controller.signal.aborted) return;
        setEventsState({
          key: listKey,
          events: [],
          meta: EMPTY_META,
          error: getErrorMessage(error),
        });
      }
    }
    void loadEvents();
    return () => {
      active = false;
      controller.abort();
    };
  }, [rangeInvalid, queryString, listKey]);

  const usersById = useMemo(
    () => new Map<string, User>(usersState.users.map((user) => [user.id, user])),
    [usersState.users],
  );

  function reload() {
    setExpandedId(null);
    setReloadToken((value) => value + 1);
  }

  function handleFilterChange(
    patch: Partial<Pick<EventFilters, "eventName" | "userId" | "from" | "to" | "sortOrder">>,
  ) {
    setExpandedId(null);
    setFilters((current) => ({ ...current, ...patch, page: 1 }));
  }

  function clearFilters() {
    setExpandedId(null);
    setFilters(DEFAULT_EVENT_FILTERS);
  }

  async function handleSendTestEvent() {
    if (sendingTest) return;
    setSendingTest(true);
    try {
      await api.post<TrackedEvent>(
        "/events",
        buildEventPayload("test_event", { source: "event_dashboard" }),
      );
      toast({
        title: "Test event sent",
        description: "Stored as test_event. Clear filters if it doesn't appear in the list.",
        tone: "success",
      });
      setExpandedId(null);
      setReloadToken((value) => value + 1);
    } catch (error) {
      toast({
        title: "Could not send test event",
        description: getErrorMessage(error),
        tone: "error",
      });
    } finally {
      setSendingTest(false);
    }
  }

  const loadingEvents = !rangeInvalid && eventsCurrent === null;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-sm text-muted">Insights</p>
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-[28px]">
            Event tracking
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted">
            Review product events captured across the workspace, filter by type or date, and check
            that tracking is working.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={reload}
            disabled={sendingTest || loadingEvents || rangeInvalid}
          >
            <RefreshCw aria-hidden="true" className="size-4" />
            Refresh
          </Button>
          <Button onClick={handleSendTestEvent} loading={sendingTest}>
            {!sendingTest && <Send aria-hidden="true" className="size-4" />}
            Send test event
          </Button>
        </div>
      </header>

      <section
        aria-label="Event filters"
        className="rounded-card border border-line bg-surface p-3 sm:p-4"
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <div>
            <label htmlFor="event-filter-name" className="mb-1.5 block text-xs font-medium text-ink-soft">
              Event
            </label>
            <Select
              id="event-filter-name"
              value={filters.eventName}
              onChange={(event) =>
                handleFilterChange({ eventName: event.target.value as EventName | "" })
              }
            >
              <option value="">All events</option>
              {EVENT_NAMES.map((name) => (
                <option key={name} value={name}>
                  {EVENT_LABELS[name]}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="event-filter-user" className="mb-1.5 block text-xs font-medium text-ink-soft">
              User
            </label>
            <Select
              id="event-filter-user"
              value={filters.userId}
              onChange={(event) => handleFilterChange({ userId: event.target.value })}
            >
              <option value="">All users</option>
              {usersState.users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="event-filter-from" className="mb-1.5 block text-xs font-medium text-ink-soft">
              From
            </label>
            <Input
              id="event-filter-from"
              type="date"
              value={filters.from}
              onChange={(event) => handleFilterChange({ from: event.target.value })}
            />
          </div>
          <div>
            <label htmlFor="event-filter-to" className="mb-1.5 block text-xs font-medium text-ink-soft">
              To
            </label>
            <Input
              id="event-filter-to"
              type="date"
              value={filters.to}
              onChange={(event) => handleFilterChange({ to: event.target.value })}
            />
          </div>
          <div>
            <label htmlFor="event-filter-order" className="mb-1.5 block text-xs font-medium text-ink-soft">
              Order
            </label>
            <Select
              id="event-filter-order"
              value={filters.sortOrder}
              onChange={(event) =>
                handleFilterChange({ sortOrder: event.target.value as SortOrder })
              }
            >
              <option value="desc">Newest first</option>
              <option value="asc">Oldest first</option>
            </Select>
          </div>
        </div>

        {rangeInvalid && (
          <p role="alert" className="mt-3 flex items-start gap-1.5 text-sm text-danger">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            Start date must be on or before end date.
          </p>
        )}

        {filtersActive && (
          <div className="mt-3 flex justify-end border-t border-line pt-3">
            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-ink-soft">
              <X aria-hidden="true" className="size-4" />
              Clear filters
            </Button>
          </div>
        )}
      </section>

      {rangeInvalid ? (
        <div className="rounded-card border border-dashed border-line-strong bg-surface-muted/70 px-5 py-10 text-center">
          <p className="text-sm font-medium text-ink">Fix the date range to load events</p>
          <p className="mt-1 text-sm text-muted">
            The start date needs to be on or before the end date.
          </p>
        </div>
      ) : (
        <>
          <EventSummaryCards
            summary={summaryCurrent?.summary ?? null}
            loading={!summaryCurrent}
            error={summaryCurrent?.error ?? null}
            onRetry={reload}
          />

          <section aria-labelledby="events-heading" className="space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2
                id="events-heading"
                className="text-base font-semibold tracking-[-0.01em] text-ink"
              >
                Event log
              </h2>
              {eventsCurrent && !eventsCurrent.error && (
                <p className="text-xs text-muted tabular-nums">
                  {formatCount(eventsCurrent.meta.total, "event")}
                </p>
              )}
            </div>

            {!eventsCurrent ? (
              <EventListSkeleton />
            ) : eventsCurrent.error ? (
              <ErrorState
                title="Couldn't load events"
                description={eventsCurrent.error}
                onRetry={reload}
              />
            ) : eventsCurrent.events.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title={filtersActive ? "No events match these filters" : "No events recorded yet"}
                description={
                  filtersActive
                    ? "Try a wider date range or adjust the active filters."
                    : "Events from across the workspace will appear here as they happen."
                }
                action={
                  filtersActive ? (
                    <Button variant="secondary" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <>
                <EventList
                  events={eventsCurrent.events}
                  usersById={usersById}
                  expandedId={expandedId}
                  onToggle={(id) =>
                    setExpandedId((current) => (current === id ? null : id))
                  }
                />
                <Pagination
                  page={eventsCurrent.meta.page}
                  totalPages={eventsCurrent.meta.totalPages}
                  total={eventsCurrent.meta.total}
                  onPageChange={(page) => {
                    setExpandedId(null);
                    setFilters((current) => ({ ...current, page }));
                  }}
                  itemLabel="events"
                />
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export function EventsDashboard() {
  const user = useCurrentUser();
  if (user.role !== "ADMIN") return <ForbiddenView />;
  return <AdminEvents />;
}
