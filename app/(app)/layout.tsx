import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { AppShellFallback } from "@/components/layout/app-shell-fallback";
import { requireServerUser } from "@/lib/session";

export const instant = false;

async function ProtectedShell({ children }: { children: ReactNode }) {
  const user = await requireServerUser();
  return (
    <AppShell key={user.id} user={user}>
      {children}
    </AppShell>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AppShellFallback />}>
      <ProtectedShell>{children}</ProtectedShell>
    </Suspense>
  );
}
