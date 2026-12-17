import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { signUp } from "@/lib/actions/auth";
import { getProfile, safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Create an account | MithaiMart" };

export default async function Page({ searchParams }: PageProps<"/signup">) {
  const next = safeNext((await searchParams).next);
  if (await getProfile()) redirect(next);

  return (
    <div className="page max-w-[520px]">
      <h1 className="title">Create an account</h1>
      <p className="mt-3 mb-7 text-[19px]">Your first name shows on reviews you write.</p>
      <ActionForm action={signUp} submitLabel="Create an account" pendingLabel="Creating your account" className="grid gap-4">
        <input type="hidden" name="next" value={next} />
        <label className="font-bold">Name<input name="name" required maxLength={100} autoComplete="name" className="field" /></label>
        <label className="font-bold">Email<input name="email" type="email" required autoComplete="email" className="field" /></label>
        <label className="font-bold">Password, at least 8 characters<input name="password" type="password" required minLength={8} autoComplete="new-password" className="field" /></label>
      </ActionForm>
      <p className="mt-6">Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="link">Log in</Link></p>
    </div>
  );
}
