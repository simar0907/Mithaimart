import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { logIn } from "@/lib/actions/auth";
import { getProfile, safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Log in | MithaiMart" };

export default async function Page({ searchParams }: PageProps<"/login">) {
  const next = safeNext((await searchParams).next);
  if (await getProfile()) redirect(next);

  return (
    <div className="page max-w-[520px]">
      <h1 className="title">Log in</h1>
      <p className="mt-3 mb-7 text-[19px]">Log in to use your cart, check out and see your orders.</p>
      <ActionForm action={logIn} submitLabel="Log in" pendingLabel="Logging in" className="grid gap-4">
        <input type="hidden" name="next" value={next} />
        <label className="font-bold">Email<input name="email" type="email" required autoComplete="email" className="field" /></label>
        <label className="font-bold">Password<input name="password" type="password" required autoComplete="current-password" className="field" /></label>
      </ActionForm>
      <p className="mt-6">New here? <Link href={`/signup?next=${encodeURIComponent(next)}`} className="link">Create an account</Link></p>
    </div>
  );
}
