"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CircleAlert, MessageSquare, Search, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { api, getErrorMessage } from "@/lib/api";
import { formatCount, formatDateTime } from "@/lib/format";
import {
  COMMENTS_PAGE_SIZE,
  DEFAULT_COMMENT_FILTERS,
  buildCommentQuery,
  type CommentFilters,
} from "@/lib/tasks";
import { trackEvent } from "@/lib/tracker";
import type { Comment, Paginated, PaginationMeta } from "@/lib/types";

interface CommentsState {
  key: string;
  comments: Comment[];
  meta: PaginationMeta;
  error: string | null;
}

const EMPTY_META: PaginationMeta = { page: 1, limit: COMMENTS_PAGE_SIZE, total: 0, totalPages: 0 };

function CommentsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading comments" className="space-y-5 py-4">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="flex gap-3">
          <Skeleton className="size-7 shrink-0 rounded-control" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CommentsSection({
  taskId,
  onCommentCreated,
}: {
  taskId: string;
  onCommentCreated?: () => void;
}) {
  const toast = useToast();
  const [filters, setFilters] = useState<CommentFilters>(DEFAULT_COMMENT_FILTERS);
  const [searchInput, setSearchInput] = useState("");
  const appliedSearchRef = useRef("");
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<CommentsState | null>(null);
  const [content, setContent] = useState("");
  const [contentError, setContentError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(
    () => () => {
      setSubmitting(false);
    },
    [],
  );

  const queryString = buildCommentQuery(filters);
  const requestKey = `${taskId}:${queryString}#${reloadToken}`;
  const current = state?.key === requestKey ? state : null;

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    api
      .get<Paginated<Comment>>(`/tasks/${taskId}/comments?${queryString}`, {
        signal: controller.signal,
      })
      .then((response) => {
        if (active) {
          setState({
            key: requestKey,
            comments: response.data,
            meta: response.meta,
            error: null,
          });
        }
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        setState({
          key: requestKey,
          comments: [],
          meta: EMPTY_META,
          error: getErrorMessage(error),
        });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [taskId, queryString, requestKey]);

  useEffect(() => {
    const query = searchInput.trim();
    if (query === appliedSearchRef.current) return;
    const timer = setTimeout(() => {
      appliedSearchRef.current = query;
      setFilters((currentFilters) => ({ ...currentFilters, search: query, page: 1 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const searchActive = Boolean(filters.search);

  function reload() {
    setReloadToken((value) => value + 1);
  }

  function clearSearch() {
    setSearchInput("");
    appliedSearchRef.current = "";
    setFilters((currentFilters) => ({ ...currentFilters, search: "", page: 1 }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const trimmed = content.trim();
    if (!trimmed) {
      setContentError("Write a comment before posting.");
      return;
    }
    if (trimmed.length > 2000) {
      setContentError("Comments must be 2000 characters or fewer.");
      return;
    }

    setSubmitting(true);
    setContentError(null);
    setFormError(null);
    try {
      const created = await api.post<Comment>(`/tasks/${taskId}/comments`, { content: trimmed });
      setContent("");
      trackEvent("comment_created", { taskId, commentId: created.id });
      toast({ title: "Comment posted", tone: "success" });
      onCommentCreated?.();
      const hasSearch = Boolean(filters.search || searchInput.trim());
      if (hasSearch) {
        setSearchInput("");
        appliedSearchRef.current = "";
      }
      if (filters.sortOrder === "asc" && !hasSearch) {
        const total = (current?.meta.total ?? 0) + 1;
        const lastPage = Math.max(1, Math.ceil(total / COMMENTS_PAGE_SIZE));
        setFilters((currentFilters) => ({ ...currentFilters, page: lastPage }));
      } else if (hasSearch || filters.page > 1) {
        setFilters((currentFilters) => ({ ...currentFilters, search: "", page: 1 }));
      }
      reload();
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="comments-heading" className="rounded-card border border-line bg-surface">
      <div className="border-b border-line px-5 py-4 sm:px-6">
        <h2 id="comments-heading" className="flex items-center gap-2 text-sm font-semibold text-ink">
          <MessageSquare aria-hidden="true" className="size-4 text-muted" />
          Comments
          {current && (
            <span className="text-xs font-normal text-muted tabular-nums">
              ({formatCount(current.meta.total, "comment")})
            </span>
          )}
        </h2>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_10.5rem]">
          <div className="relative">
            <label htmlFor="comment-search" className="sr-only">
              Search comments
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            />
            <Input
              id="comment-search"
              type="search"
              placeholder="Search comments"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className="pl-10"
            />
          </div>
          <div>
            <label htmlFor="comment-sort" className="sr-only">
              Sort comments
            </label>
            <Select
              id="comment-sort"
              value={filters.sortOrder}
              onChange={(event) =>
                setFilters((currentFilters) => ({
                  ...currentFilters,
                  sortOrder: event.target.value as CommentFilters["sortOrder"],
                  page: 1,
                }))
              }
            >
              <option value="asc">Oldest first</option>
              <option value="desc">Newest first</option>
            </Select>
          </div>
        </div>
      </div>

      <form noValidate onSubmit={handleSubmit} className="border-b border-line px-5 py-5 sm:px-6">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="comment-content" className="block text-sm font-medium text-ink">
            Add a comment
          </label>
          <span className="text-xs text-muted tabular-nums">{content.length} / 2000</span>
        </div>
        <Textarea
          id="comment-content"
          name="content"
          rows={3}
          maxLength={2000}
          placeholder="Share an update, ask a question, or record a decision."
          value={content}
          onChange={(event) => {
            setContent(event.target.value);
            if (contentError) setContentError(null);
            if (formError) setFormError(null);
          }}
          aria-invalid={Boolean(contentError)}
          aria-describedby={contentError ? "comment-content-error" : undefined}
          className="mt-1.5"
        />
        {contentError && (
          <p id="comment-content-error" className="mt-1.5 flex items-start gap-1.5 text-sm text-danger">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {contentError}
          </p>
        )}
        {formError && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2.5 rounded-control border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm text-danger"
          >
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}
        <div className="mt-3 flex justify-end">
          <Button type="submit" loading={submitting} className="w-full sm:w-auto">
            Post comment
          </Button>
        </div>
      </form>

      <div className="px-5 sm:px-6">
        {current === null ? (
          <CommentsSkeleton />
        ) : current.error ? (
          <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
            <CircleAlert aria-hidden="true" className="size-5 text-danger" />
            <div>
              <p className="text-sm font-medium text-ink">Couldn&apos;t load comments</p>
              <p className="mt-1 text-sm text-muted">{current.error}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={reload}>
              Try again
            </Button>
          </div>
        ) : current.comments.length === 0 ? (
          searchActive ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <p className="text-sm font-medium text-ink">
                No comments match &ldquo;{filters.search}&rdquo;
              </p>
              <p className="text-sm text-muted">Try a different search term.</p>
              <Button variant="ghost" size="sm" onClick={clearSearch} className="mt-1">
                <X aria-hidden="true" className="size-4" />
                Clear search
              </Button>
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-ink">No comments yet</p>
              <p className="mt-1 text-sm text-muted">
                Add the first comment above to start the conversation.
              </p>
            </div>
          )
        ) : (
          <ul aria-label="Comments" className="divide-y divide-line">
            {current.comments.map((comment) => (
              <li key={comment.id} className="flex gap-3 py-4">
                <Avatar name={comment.author.name} size="sm" decorative className="mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm font-medium text-ink">{comment.author.name}</span>
                    {comment.author.role === "ADMIN" && <Badge tone="accent">Admin</Badge>}
                    <time
                      dateTime={comment.createdAt}
                      className="text-xs text-muted tabular-nums"
                    >
                      {formatDateTime(comment.createdAt)}
                    </time>
                  </div>
                  <p className="mt-1.5 whitespace-pre-line break-words text-sm leading-relaxed text-ink-soft">
                    {comment.content}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {current && !current.error && current.meta.total > 0 && (
        <div className="px-5 pb-5 sm:px-6">
          <Pagination
            page={current.meta.page}
            totalPages={current.meta.totalPages}
            total={current.meta.total}
            onPageChange={(page) =>
              setFilters((currentFilters) => ({ ...currentFilters, page }))
            }
            disabled={submitting}
            itemLabel="comments"
          />
        </div>
      )}
    </section>
  );
}
