"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { setQuantity } from "@/lib/actions/cart";
import type { CartLine } from "@/lib/cart";
import { formatPrice, formatWeight } from "@/lib/store-rules";
import { QuantityPicker } from "./quantity-picker";
import { BoxPhoto } from "./photo";

export function CartLines({ lines }: { lines: CartLine[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const change = (id: number, quantity: number) =>
    startTransition(async () => setError((await setQuantity(id, quantity))?.error ?? ""));

  return (
    <div>
      {error && <p role="alert" className="mb-4 rounded-lg bg-[#fde3ee] px-4 py-3 font-bold text-[#8a0c43]">{error}</p>}
      <ul>
        {lines.map((line) => (
          <li key={line.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-[#e7d7df] py-5">
            <BoxPhoto photos={line.photos} width={96} className="h-[72px] w-[72px] rounded-md" />
            <div className="min-w-[150px] flex-1">
              <p className="text-[21px] leading-tight font-bold">{line.href ? <Link href={line.href}>{line.name}</Link> : line.name}</p>
              <p className="text-plum-soft">{formatWeight(line.grams)} for {formatPrice(line.price)}. Keeps {line.shelfLifeDays} days.</p>
              {line.shortOf.length > 0 && <p className="font-bold text-[#8a0c43]">Not enough in stock: {line.shortOf.join("; ")}</p>}
            </div>
            <QuantityPicker quantity={line.quantity} min={1} disabled={pending} onChange={(quantity) => change(line.id, quantity)} name={line.name} />
            <p className="min-w-[90px] text-right text-[21px] font-bold">{formatPrice(line.price * line.quantity)}</p>
            <button type="button" disabled={pending} onClick={() => change(line.id, 0)} aria-label={`Remove ${line.name}`} className="link min-h-11">Remove</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
