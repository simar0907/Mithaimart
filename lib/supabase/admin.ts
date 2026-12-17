import "server-only";
import { createClient } from "@supabase/supabase-js";

// Uses the secret key, which skips every access rule. Only for saving AI review summaries.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}
