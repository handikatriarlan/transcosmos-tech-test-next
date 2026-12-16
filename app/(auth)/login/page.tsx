import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthCardSkeleton } from "@/components/auth/auth-card-skeleton";
import { LoginForm } from "@/components/auth/login-form";
import { getServerUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Sign in",
};

async function LoginGate() {
  const user = await getServerUser();
  if (user) redirect("/tasks");
  return <LoginForm />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <LoginGate />
    </Suspense>
  );
}
