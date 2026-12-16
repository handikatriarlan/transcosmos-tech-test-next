import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthCardSkeleton } from "@/components/auth/auth-card-skeleton";
import { RegisterForm } from "@/components/auth/register-form";
import { getServerUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Create account",
};

async function RegisterGate() {
  const user = await getServerUser();
  if (user) redirect("/tasks");
  return <RegisterForm />;
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <RegisterGate />
    </Suspense>
  );
}
