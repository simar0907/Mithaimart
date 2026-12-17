// What an action sends back when it does not move to another page.
export type ActionResult = { error?: string; message?: string; needsLogin?: boolean } | undefined;

// Messages our own database functions write for shoppers. Anything else stays in the server log.
export function friendlyError(error: { code?: string; message: string }, fallback: string) {
  if (error.code === "P0001") return error.message;
  console.error(fallback, error.message);
  return fallback;
}

export const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
