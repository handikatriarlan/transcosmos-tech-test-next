# Folio — Task Workspace Frontend

Next.js 16 App Router frontend for the Task Management Platform. It pairs with the NestJS API in `../transcosmos-tech-test-nest` and runs on `http://localhost:3001`.

The working product name is **Folio**. The UI direction, tokens, type scale, and layout rules are documented in [`DESIGN.md`](./DESIGN.md): a warm editorial productivity workspace built with Tailwind CSS 4 and `lucide-react` (no component library).

## Prerequisites

- [Bun](https://bun.sh) 1.4+ (pinned `bun@1.4.5`).
- The Nest API running at `http://localhost:3000` with Docker databases up, migrated, and seeded (see the sibling repo README).

## Setup

```bash
bun install
cp .env.example .env.local     # NEXT_PUBLIC_API_URL=http://localhost:3000/api
bun run dev                    # http://localhost:3001
```

For a production build:

```bash
bun run build
bun run start                  # http://localhost:3001
```

`.env.local` is git-ignored; `.env.example` documents the only required variable:

| Variable | Example | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3000/api` | Base URL for all API and event requests |

Seeded accounts for local testing: `admin@example.com` / `Admin123!` (admin) and `member@example.com` / `Member123!` (member). Registration in the UI creates a `MEMBER`.

## Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Next dev server on port 3001 |
| `bun run build` | Production build and TypeScript check |
| `bun run start` | Serve the production build on port 3001 |
| `bun run lint` | ESLint |
| `bun run test` | Vitest + Testing Library (jsdom) |

## Screens and behavior

- **`/login` and `/register`** — Split editorial auth layout. Client-side validation focuses the first invalid field, server errors appear inline, and signed-in users are redirected to `/tasks`.
- **`/tasks`** — Protected workspace. Debounced search, status/priority/assignee/sort filters, pagination, skeleton/empty/error states, and a responsive task list: a table at `xl` and cards below it. Create and edit use a native accessible `<dialog>`; delete uses a confirmation dialog; the status control is available inline per row/card.
- **`/tasks/[id]`** — Task detail with description, metadata, role-aware actions, and a comments section with search, sort, pagination, and a 2000-character composer. Creators and admins can edit or delete; assignees can change status. Non-visible tasks surface an error state.
- **`/events`** — Admin-only event verification dashboard: total and per-event summary cards, event-name, user, sort-order, and inclusive date-range filters (invalid ranges are blocked client-side), paginated log (table at `xl`, cards below), expandable metadata/details, refresh, and a **Send test event** button. Members do not see the nav item; visiting directly renders an "Admins only" state without fetching event data, and the API also returns `403`.
- **App shell** — Server-checked session in `app/(app)/layout.tsx` (cookies + `/auth/me` inside `<Suspense>` because `cacheComponents` is enabled); unauthenticated visitors redirect to `/login`. Desktop sidebar from `lg`, mobile menu dialog below it. `UserProvider` supplies the current user to client components.

Accessibility and UX details: every interactive target is at least 44px tall, focus rings are visible, statuses/priorities/tags always pair color with text, dialogs restore focus and support Escape, and transitions respect `prefers-reduced-motion`. Dark mode is intentionally out of scope.

## Event tracking map

Events are sent best-effort with `fetch(..., { credentials: "include", keepalive: true })` from `lib/tracker.ts`; metadata is sanitized client-side and identity is derived server-side from the session.

| Event | Fired from |
| --- | --- |
| `user_registered` | `components/auth/register-form.tsx` after successful registration |
| `user_logged_in` | `components/auth/login-form.tsx` after successful login |
| `user_logged_out` | `components/layout/app-shell.tsx` on logout |
| `page_view` | `components/layout/page-view-tracker.tsx` on pathname change in the app shell |
| `task_search` | `components/tasks/tasks-workspace.tsx` for debounced non-empty searches |
| `task_created` / `task_updated` | `components/tasks/tasks-workspace.tsx` after create/edit; detail edit fires `task_updated` |
| `task_status_changed` | Inline status change in `tasks-workspace.tsx` and detail status select in `task-detail.tsx` |
| `task_deleted` | Delete confirmation handlers in `tasks-workspace.tsx` and `task-detail.tsx` |
| `comment_created` | `components/comments/comments-section.tsx` after posting |
| `test_event` | **Send test event** in `components/events/events-dashboard.tsx` (`metadata: { source: "event_dashboard" }`) |

## Manual verification

1. Start Docker databases, migrate, seed, and run the API (`bun run start:dev` in the Nest repo).
2. Run this app with `bun run dev` and open `http://localhost:3001`.
3. Sign in as `member@example.com`, create a task, change its status, open it, and add a comment. Confirm the nav has no Event tracking link and that visiting `/events` directly shows the admins-only state.
4. Log out and sign in as `admin@example.com`. Open **Event tracking** and confirm the events above appear in the summary and log, with resolved user names and expandable metadata. Use **Send test event** and refresh; filter by `test_event`, user, sort order, or a date range to verify filters.
5. Resize to a phone width (for example 390px) and confirm tasks/events switch to cards without horizontal scrolling.

## Design and implementation decisions

- **Server session gate, client data fetching**: the protected layout verifies the session server-side, while lists/mutations fetch from client components with `cache: "no-store"` and `credentials: "include"`. This keeps navigation instant and avoids caching per-user data, at the cost of a loading state on first paint.
- **Native `<dialog>`** powers modals and the mobile menu: focus trapping and Escape come from the platform. In jsdom, `showModal` is not implemented, so `Dialog` falls back to the `open` attribute for tests.
- **No global state library**: small context providers (`UserProvider`, `ToastProvider`) and component-local state cover the app's needs.
- **Inline status updates** are non-optimistic; the control disables while the request is in flight and then shows a toast, keeping server and UI consistent without rollback logic.
- **No dark mode, no brand assets**: Folio is a placeholder wordmark in Geist; the light warm palette is tuned for WCAG AA contrast.
- **Tracking never blocks the UI**: failed event posts are swallowed, and `test_event` uses the same public ingest path with server-derived identity.
- **Trailing behavior**: `task_search` only fires for non-empty search queries (clearing search is silent), and the dashboard notes that active filters may hide a newly sent test event.

## Testing

```bash
bun run test    # 41 tests across 8 files: lib helpers, auth form, task dialogs/list, events dashboard
bun run lint
bun run build
```

Tests use Vitest with jsdom and Testing Library. `vitest.config.mts` aliases `@/` to the repo root; `next/link` and API calls are mocked in component tests, and `lib/tracker.test.ts` covers payload sanitization and fetch failure swallowing.
