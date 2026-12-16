import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { API_BASE_URL } from "./config";
import type { User } from "./types";

export async function getServerUser(): Promise<User | null> {
  const cookieHeader = (await cookies()).toString();
  if (!cookieHeader) return null;

  try {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { cookie: cookieHeader, accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return null;
    return (await response.json()) as User;
  } catch {
    return null;
  }
}

export async function requireServerUser(): Promise<User> {
  const user = await getServerUser();
  if (!user) redirect("/login");
  return user;
}
