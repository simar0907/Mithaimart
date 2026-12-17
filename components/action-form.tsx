"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/actions/result";

type Props = {
  action: (form: FormData) => Promise<ActionResult>;
  submitLabel: string;
  pendingLabel: string;
  children: React.ReactNode;
  className?: string;
  buttonClass?: string;
};

// A form that calls the server, keeps what you typed if something is wrong, and says what happened.
export function ActionForm({ action, submitLabel, pendingLabel, children, className, buttonClass = "btn-pink min-h-[52px] px-7 text-lg" }: Props) {
  const [result, setResult] = useState<ActionResult>();
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setResult(undefined);
    startTransition(async () => {
      const reply = await action(form);
      if (reply?.needsLogin) router.push(`/login?next=${encodeURIComponent(pathname)}`);
      else setResult(reply);
    });
  }

  return (
    <form onSubmit={submit} className={className}>
      {children}
      {result?.error && <p role="alert" className="rounded-lg bg-[#fde3ee] px-4 py-3 font-bold text-[#8a0c43]">{result.error}</p>}
      {result?.message && <p role="status" className="rounded-lg bg-green-tile px-4 py-3 font-bold">{result.message}</p>}
      <button type="submit" disabled={pending} className={buttonClass}>{pending ? pendingLabel : submitLabel}</button>
    </form>
  );
}
