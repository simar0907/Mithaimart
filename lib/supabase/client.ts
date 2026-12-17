import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

// For code that runs in the browser, such as the login form we add next.
export function createClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key);
}
