# Folio — Task Workspace Frontend

Next.js 16 App Router frontend for the Task Management Platform. It pairs with the NestJS 12 REST API and runs on `http://localhost:3001`.

The working product name is **Folio**. Its UI direction, color tokens, type scale, and layout rules are documented in [`DESIGN.md`](./DESIGN.md): a warm editorial productivity workspace built with Tailwind CSS 4 and `lucide-react` (no component library).

## Repositories & Architecture

| Component | Stack | Default URL | Repository |
| --- | --- | --- | --- |
| **Frontend Workspace (Folio)** (this repo) | Next.js 16 (App Router), React 19, Tailwind CSS 4 | `http://localhost:3001` | [handikatriarlan/transcosmos-tech-test-next](https://github.com/handikatriarlan/transcosmos-tech-test-next) |
| **Backend API** | NestJS 12, TypeORM, PostgreSQL 18, Mongoose, MongoDB 8 | `http://localhost:3000` | [handikatriarlan/transcosmos-tech-test-nest](https://github.com/handikatriarlan/transcosmos-tech-test-nest) |

```text
Browser (http://localhost:3001)
  ├── Server Components (app/(app)/layout.tsx checks `sid` cookie via GET /api/auth/me)
  └── Client Components (`fetch(..., { credentials: "include" })` + best-effort event tracker)
        │
        ▼
NestJS API (http://localhost:3000/api)
  ├── PostgreSQL 18 (:5433) — users, sessions, tasks, comments
  └── MongoDB 8 (:27018)   — append-only `events` log
```

---

## Prerequisites

- [Bun](https://bun.sh) 1.4+ (pinned `bun@1.4.5`)
- Node.js 24+ / 26+ (used by backend compiled output and migrations)
- Docker with Docker Compose v2

---

## End-to-End Quick Start (Backend + Frontend)

### Step 1: Clone, migrate, seed, and run the Backend API (`:3000`)

```bash
mkdir -p task-management-platform && cd task-management-platform

git clone https://github.com/handikatriarlan/transcosmos-tech-test-nest.git
git clone https://github.com/handikatriarlan/transcosmos-tech-test-next.git

cd transcosmos-tech-test-nest
bun install
cp .env.example .env
docker compose up -d
docker compose ps             # Wait until postgres and mongo are "(healthy)"
bun run db:migrate
bun run db:seed               # Idempotent: inserts 3 users, 4 tasks, 3 comments
bun run start:dev             # Runs API on http://localhost:3000
```

Verify the backend is healthy before starting the frontend:

```bash
curl -s http://localhost:3000/health
# Expect {"status":"ok", ...} with postgres and mongo "up"
```

### Step 2: Install & run the Frontend (`:3001`)

Open a new terminal in `task-management-platform/transcosmos-tech-test-next`:

```bash
cd transcosmos-tech-test-next
bun install
cp .env.example .env.local
bun run dev                   # Runs Next.js dev server on http://localhost:3001
```

For a production build:

```bash
bun run build
bun run start                 # Serves production build on http://localhost:3001
```

`.env.local` is git-ignored. `.env.example` defines the only required variable:

| Variable | Example | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3000/api` | Base URL for all API and event tracking requests |

Open [http://localhost:3001](http://localhost:3001) in your browser.

---

## Dummy / Seeded Accounts

Running `bun run db:seed` in the backend repository creates 3 accounts, 4 sample tasks, and 3 sample comments. Public registration on `/register` always creates a `MEMBER`.

| Role | Name | Email | Password | Initial visible tasks (out of 4 seeded) |
| --- | --- | --- | --- | --- |
| `ADMIN` | Avery Admin | `admin@example.com` | `Admin123!` | **4 tasks** (all tasks in the workspace) + full access to `/events` |
| `MEMBER` | Morgan Member | `member@example.com` | `Member123!` | **2 tasks** (`Finalize Q1 launch checklist` assigned to them, `Review onboarding copy` created by & assigned to them) |
| `MEMBER` | Riley Member | `member2@example.com` | `Member123!` | **1 task** (`Audit workspace permissions` assigned to them) |

---

## Step-by-Step Usage Tutorial (How to Use the App)

1. **Sign in or register (`/login`, `/register`)**
   - Visit [http://localhost:3001](http://localhost:3001) (redirects unauthenticated visitors to `/login`).
   - Sign in with one of the seeded accounts above (for example `member@example.com` / `Member123!`), or follow **Create an account** (`/register`) to register a new `MEMBER` account.
   - Signing in or registering sets an `HttpOnly` session cookie (`sid`) and tracks `user_logged_in` / `user_registered`.

2. **Manage tasks on `/tasks`**
   - Click **New task** to open the accessible task creation dialog (`title`, optional `description`, `status`, `priority`, `dueDate`, `assigneeId`) and submit.
   - Use the search box (debounced 500ms), **Status**, **Priority**, **Assignee**, and **Sort** controls, plus pagination at the bottom.
   - Change a task's status directly from the inline status dropdown on any row (desktop table at `xl`) or card (below `xl`).
   - Use **Edit** or **Delete** when permitted (creators and admins can edit/delete; member assignees can update status only).

3. **View task details & comments on `/tasks/[id]`**
   - Click any task title to open `/tasks/[id]`.
   - Inspect description, creator/assignee, due date, and role-aware Edit/Delete/Status actions.
   - Post a new comment (1–2000 characters), search existing comments, or switch comment sort order (`Oldest first` / `Newest first`).

4. **Verify RBAC isolation (Member vs. Member 2 vs. Admin)**
   - As `member@example.com`, confirm you see only your 2 visible tasks and that **Event tracking** is hidden from the sidebar/mobile menu.
   - Visit `/events` directly while signed in as a member: the UI displays an **"Admins only"** notice without fetching `/api/events`.
   - Sign out and sign in as `member2@example.com`: confirm you see only `Audit workspace permissions` (`1` task), and you can update its status but cannot edit or delete it (since `Avery Admin` created it).

5. **Inspect the Admin Event Tracking Dashboard on `/events`**
   - Sign out and sign in as `admin@example.com` / `Admin123!`.
   - Open **Event tracking** in the navigation.
   - Review the total and per-event summary cards, then click **Send test event** to emit a `test_event` with `{ source: "event_dashboard" }` and refresh the log.
   - Filter by **Event**, **User**, **From** / **To** date range, and **Sort order**, and click **Details** on any row/card to expand the stored `metadata` JSON and user-agent context.

---

## Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Next.js dev server on port `3001` |
| `bun run build` | Production build and TypeScript check |
| `bun run start` | Serve the production build on port `3001` |
| `bun run lint` | ESLint |
| `bun run test` | Vitest + Testing Library (`jsdom`) |

---

## Screens & Behavior

- **`/login` and `/register`** — Split editorial auth layout. Client-side validation focuses the first invalid field, server errors appear inline, and signed-in users are redirected to `/tasks`.
- **`/tasks`** — Protected workspace. Debounced search, status/priority/assignee/sort filters, pagination, skeleton/empty/error states, and a responsive task list: a table at `xl` and cards below it. Create and edit use a native accessible `<dialog>`; delete uses a confirmation dialog; the status control is available inline per row/card.
- **`/tasks/[id]`** — Task detail with description, metadata, role-aware actions, and a comments section with search, sort, pagination, and a 2000-character composer. Creators and admins can edit or delete; assignees can change status. Non-visible tasks surface an error state.
- **`/events`** — Admin-only event verification dashboard: total and per-event summary cards, event-name, user, sort-order, and inclusive date-range filters (invalid ranges are blocked client-side), paginated log (table at `xl`, cards below), expandable metadata/details, refresh, and a **Send test event** button. Members do not see the nav item; visiting directly renders an **"Admins only"** state without fetching event data, and the API also returns `403`.
- **App shell** — Server-checked session in `app/(app)/layout.tsx` (cookies + `/api/auth/me` inside `<Suspense>` because `cacheComponents` is enabled); unauthenticated visitors redirect to `/login`. Desktop sidebar from `lg`, mobile menu dialog below it. `UserProvider` supplies the current user to client components.

Accessibility and UX details: every interactive target is at least 44px tall, focus rings are visible, statuses/priorities/tags always pair color with text, dialogs restore focus and support Escape, and transitions respect `prefers-reduced-motion`. Dark mode is intentionally out of scope.

---

## Event Tracking Map

Events are sent best-effort with `fetch(..., { credentials: "include", keepalive: true })` from `lib/tracker.ts`; metadata is sanitized client-side and identity (`userId`, `role`) is derived server-side from the session.

| Event | Fired from |
| --- | --- |
| `user_registered` | `components/auth/register-form.tsx` after successful registration |
| `user_logged_in` | `components/auth/login-form.tsx` after successful login |
| `user_logged_out` | `components/layout/app-shell.tsx` on logout |
| `page_view` | `components/layout/page-view-tracker.tsx` on pathname change in the app shell |
| `task_search` | `components/tasks/tasks-workspace.tsx` for debounced non-empty search queries and filter/sort changes (`query`, `status`, `priority`, `assigneeId`, `sort`) |
| `task_created` / `task_updated` | `components/tasks/tasks-workspace.tsx` after create/edit; detail edit also fires `task_updated` |
| `task_status_changed` | Inline status change in `tasks-workspace.tsx` and detail status select in `task-detail.tsx` |
| `task_deleted` | Delete confirmation handlers in `tasks-workspace.tsx` and `task-detail.tsx` |
| `comment_created` | `components/comments/comments-section.tsx` after posting |
| `test_event` | **Send test event** in `components/events/events-dashboard.tsx` (`metadata: { source: "event_dashboard" }`) |

---

## Design & Implementation Decisions

- **Design system in [`DESIGN.md`](./DESIGN.md)**: warm paper canvas (`#f5f0e6`), surface (`#fffdf9`), ink (`#231f1a`), and vermilion accent (`#b83a1f`) tuned for WCAG AA contrast.
- **Next.js 16 `cacheComponents` + `export const instant = false`**: `app/(app)/layout.tsx`, `app/(app)/tasks/page.tsx`, `app/(app)/tasks/[id]/page.tsx`, `app/(app)/events/page.tsx`, and `app/page.tsx` explicitly export `export const instant = false` because they execute dynamic server redirects (`requireServerUser()` / `redirect("/tasks")`) above the render boundary.
- **Server session gate, client data fetching**: the protected layout verifies the session server-side, while lists/mutations fetch from client components with `cache: "no-store"` and `credentials: "include"`. This avoids caching per-user data, at the cost of a loading state on first paint.
- **Native `<dialog>`** powers modals and the mobile menu: focus trapping and Escape come from the platform. In jsdom, `showModal` is not implemented, so `Dialog` falls back to the `open` attribute for tests.
- **No global state library**: small context providers (`UserProvider`, `ToastProvider`) and component-local state cover the app's needs.
- **Inline status updates** are non-optimistic; the control disables while the request is in flight and then shows a toast, keeping server and UI consistent without rollback logic.
- **Tracking never blocks the UI**: failed event posts are swallowed, and `test_event` uses the same public ingest path with server-derived identity.
- **Search/filter tracking behavior**: `task_search` fires when a non-empty search query settles or when status/priority/assignee/sort filters change (clearing search with **Clear filters** is silent), and the event dashboard notes that active filters may hide a newly sent test event.

---

## Testing

```bash
bun run lint        # ESLint
bun run test        # 50 tests across 9 files (Vitest + Testing Library in jsdom)
bun run build       # Production build and TypeScript check
```

Tests use Vitest with jsdom and Testing Library. `vitest.config.mts` aliases `@/` to the repo root; `next/link` and API calls are mocked in component tests, and `lib/tracker.test.ts` covers payload sanitization and fetch failure swallowing.

---

## Troubleshooting

- **Always use `http://localhost:3001` (not `http://127.0.0.1:3001`)**: The NestJS API sets `FRONTEND_ORIGIN=http://localhost:3001` for CORS and CSRF Origin checks, and browsers isolate cookies between `localhost` and `127.0.0.1`. Opening `127.0.0.1:3001` can cause failed mutations or missing session cookies.
- **Login or task fetch fails with network error**: Confirm the backend is running and healthy at [http://localhost:3000/health](http://localhost:3000/health) and that `NEXT_PUBLIC_API_URL=http://localhost:3000/api` is set in `.env.local`.
- **Stale or missing seeded data**: In `../transcosmos-tech-test-nest`, reset the Docker volumes and re-run migrations and seeding:
  ```bash
  docker compose down -v && docker compose up -d && bun run db:migrate && bun run db:seed
  ```
