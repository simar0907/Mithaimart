import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "./supabase/server";

export type Profile = { id: string; name: string; role: "user" | "admin" };

// Who is logged in, with their role from the profiles table. Null for a visitor.
export const getProfile = cache(async (): Promise<Profile | null> => {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user) return null;
    const { data: profile } = await supabase.from("profiles").select("id, name, role").eq("id", data.user.id).maybeSingle<Profile>();
    return profile;
  } catch (error) {
    // Let Next.js handle its own signals, such as "this page needs cookies".
    if (error && typeof error === "object" && "digest" in error) throw error;
    console.error("Could not check the login:", error instanceof Error ? error.message : error);
    return null;
  }
});

export async function requireUser(next: string) {
  const profile = await getProfile();
  if (!profile) redirect(`/login?next=${encodeURIComponent(next)}`);
  return profile;
}

// The role comes from the database on every request, never from the browser.
export async function requireAdmin(next = "/admin") {
  const profile = await requireUser(next);
  if (profile.role !== "admin") redirect("/not-allowed");
  return profile;
}

// Only allow links inside this site after logging in.
export const safeNext = (next: unknown) =>
  typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : "/";
