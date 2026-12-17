"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNext } from "../auth";
import { createClient } from "../supabase/server";
import { text, type ActionResult } from "./result";

export async function signUp(form: FormData): Promise<ActionResult> {
  const name = text(form, "name");
  const email = text(form, "email");
  const password = String(form.get("password") ?? "");
  if (!name || name.length > 100) return { error: "Enter your name." };
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };

  const supabase = await createClient();
  const origin = (await headers()).get("origin") ?? "";
  const { data, error } = await supabase.auth.signUp({
    email, password, options: { data: { name }, emailRedirectTo: `${origin}/login` },
  });
  if (error) {
    if (error.code === "user_already_exists") return { error: "This email already has an account. Log in instead." };
    if (error.code === "over_email_send_rate_limit") return { error: "Too many sign-up emails were sent. Wait an hour, then try again." };
    if (error.code === "weak_password") return { error: "That password is easy to guess. Choose a longer one." };
    if (error.code === "email_address_invalid" || error.code === "validation_failed") return { error: "Enter a real email address." };
    console.error("Sign up failed:", error.message);
    return { error: "We could not create the account. Try again in a minute." };
  }
  if (!data.session) return { message: "Check your email and open the link we sent. Then log in." };

  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next")));
}

export async function logIn(form: FormData): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: text(form, "email"), password: String(form.get("password") ?? ""),
  });
  if (error?.code === "email_not_confirmed") return { error: "Open the link in your sign-up email first, then log in." };
  if (error) return { error: "That email and password do not match. Check both and try again." };

  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next")));
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
