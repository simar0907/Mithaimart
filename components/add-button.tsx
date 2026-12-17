"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addToCart, type CartItem } from "@/lib/actions/cart";

type Props = { items: CartItem[]; label?: string; describe: string; className?: string };

// Adds to the cart in the database. Logged-out visitors go to the login page first.
export function AddButton({ items, label = "Add", describe, className = "btn-pink" }: Props) {
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ text: string; isError: boolean } | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  function add() {
    setNotice(null);
    startTransition(async () => {
      const result = await addToCart(items);
      if (result?.needsLogin) {
        router.push(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }
      setNotice({ text: result?.error ?? "Added", isError: Boolean(result?.error) });
      if (!result?.error) setTimeout(() => setNotice(null), 2000);
    });
  }

  const added = notice && !notice.isError;
  return (
    <div>
      <button type="button" onClick={add} disabled={pending} aria-label={`Add ${describe} to cart`} className={className}>
        {pending ? "Adding" : added ? "Added" : label}
      </button>
      <p role="status" className={notice?.isError ? "mt-2 max-w-[16em] text-[15px] font-bold" : "sr-only"}>
        {notice ? (notice.isError ? notice.text : `${describe} added to your cart`) : ""}
      </p>
    </div>
  );
}
