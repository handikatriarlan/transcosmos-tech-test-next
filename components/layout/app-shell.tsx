"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Activity, ListTodo, LogOut, Menu, X, type LucideIcon } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ToastProvider } from "@/components/ui/toast";
import { Wordmark } from "@/components/brand/wordmark";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { trackEvent } from "@/lib/tracker";
import type { User } from "@/lib/types";
import { PageViewTracker, resetPageViewTracking } from "./page-view-tracker";
import { UserProvider } from "./user-context";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({
  pathname,
  items,
  onNavigate,
}: {
  pathname: string;
  items: NavItem[];
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Workspace">
      <ul className="space-y-1">
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-control border px-3 text-sm transition-colors duration-150",
                  active
                    ? "border-line bg-surface font-semibold text-ink"
                    : "border-transparent font-medium text-ink-soft hover:bg-surface/60 hover:text-ink",
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn("size-4 shrink-0", active ? "text-accent" : "text-muted")}
                />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function AccountPanel({
  user,
  loggingOut,
  onLogout,
}: {
  user: User;
  loggingOut: boolean;
  onLogout: () => void;
}) {
  return (
    <div className="border-t border-line p-3">
      <div className="flex items-center gap-3 px-2 py-2">
        <Avatar name={user.name} decorative />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
        </div>
      </div>
      <div className="mt-1 flex items-center justify-between gap-2 px-2 pb-1">
        <Badge tone={user.role === "ADMIN" ? "accent" : "neutral"}>
          {user.role === "ADMIN" ? "Admin" : "Member"}
        </Badge>
        <Button
          variant="ghost"
          size="sm"
          onClick={onLogout}
          loading={loggingOut}
          className="px-2.5 text-xs text-ink-soft"
        >
          {!loggingOut && <LogOut aria-hidden="true" className="size-4" />}
          Log out
        </Button>
      </div>
    </div>
  );
}

export function AppShell({ user, children }: { user: User; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileNavRef = useRef<HTMLDialogElement>(null);

  const items: NavItem[] = [{ href: "/tasks", label: "Tasks", icon: ListTodo }];
  if (user.role === "ADMIN") {
    items.push({ href: "/events", label: "Event tracking", icon: Activity });
  }

  useEffect(() => {
    const dialog = mobileNavRef.current;
    if (!dialog) return;
    if (mobileOpen) {
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      }
    } else if (dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [mobileOpen]);

  useEffect(
    () => () => {
      setLoggingOut(false);
      setMobileOpen(false);
    },
    [],
  );

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await Promise.race([
        trackEvent("user_logged_out"),
        new Promise<void>((resolve) => setTimeout(resolve, 500)),
      ]);
      try {
        await api.post<void>("/auth/logout", undefined);
      } catch {
        // The session is cleared client-side even when the server session already expired.
      }
      resetPageViewTracking();
      setMobileOpen(false);
      router.replace("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <ToastProvider>
      <UserProvider user={user}>
      <PageViewTracker />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-control focus:bg-surface focus:px-4 focus:py-3 focus:text-sm focus:font-medium focus:text-ink focus:shadow-overlay"
      >
        Skip to content
      </a>

      <div className="min-h-dvh lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-canvas-deep/80 lg:flex">
          <div className="flex h-16 items-center border-b border-line px-5">
            <Wordmark withDescriptor />
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-4">
            <NavLinks pathname={pathname} items={items} />
          </div>
          <AccountPanel user={user} loggingOut={loggingOut} onLogout={handleLogout} />
        </aside>

        <div className="flex min-h-dvh min-w-0 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-canvas px-4 lg:hidden">
            <Wordmark />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMobileOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={mobileOpen}
            >
              <Menu aria-hidden="true" className="size-4" />
              Menu
            </Button>
          </header>

          <main
            id="main-content"
            className="min-w-0 flex-1 px-4 pb-10 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8"
          >
            <div className="mx-auto w-full max-w-6xl">{children}</div>
          </main>
        </div>
      </div>

      <dialog
        ref={mobileNavRef}
        aria-label="Workspace menu"
        onClose={() => setMobileOpen(false)}
        onCancel={(event) => {
          event.preventDefault();
          setMobileOpen(false);
        }}
        onClick={(event) => {
          if (event.target === mobileNavRef.current) setMobileOpen(false);
        }}
        className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(20rem,88vw)] max-w-none overflow-hidden rounded-none border-0 border-l border-line bg-canvas-deep p-0 text-ink shadow-overlay backdrop:bg-ink/50 open:flex open:flex-col"
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <Wordmark withDescriptor />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="flex size-11 items-center justify-center rounded-control text-muted transition-colors hover:bg-surface hover:text-ink"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
        <div className="flex flex-1 flex-col justify-between overflow-y-auto p-3">
          <NavLinks pathname={pathname} items={items} onNavigate={() => setMobileOpen(false)} />
          <div className="-mx-3 mt-4">
            <AccountPanel user={user} loggingOut={loggingOut} onLogout={handleLogout} />
          </div>
        </div>
      </dialog>
      </UserProvider>
    </ToastProvider>
  );
}
