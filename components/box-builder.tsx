"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buildBox, type BuiltBox } from "@/lib/actions/box-builder";
import type { CartItem } from "@/lib/actions/cart";
import { formatPrice, formatWeight, priceFor } from "@/lib/store-rules";
import type { Product } from "@/lib/types";
import { AddButton } from "./add-button";
import { Photo } from "./photo";

// Splits a weight into the packs we sell: 1 kg, 500 g and 250 g.
function toPacks(productId: number, grams: number): CartItem[] {
  let left = grams;
  return [1000, 500, 250].flatMap((size) => {
    const quantity = Math.floor(left / size);
    left -= quantity * size;
    return quantity > 0 ? [{ productId, grams: size, quantity }] : [];
  });
}

export function BoxBuilder({ products, festivals }: { products: Product[]; festivals: string[] }) {
  const [box, setBox] = useState<BuiltBox | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function build(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    startTransition(async () => {
      const result = await buildBox(String(form.get("festival")), Number(form.get("people")), Number(form.get("budget")));
      if ("needsLogin" in result) router.push("/login?next=/");
      else if ("error" in result) {
        setBox(null);
        setError(result.error);
      } else setBox(result.box);
    });
  }

  const rows = (box?.mix ?? []).flatMap(({ productId, grams }) => {
    const product = products.find((p) => p.id === productId);
    return product ? [{ product, grams, price: priceFor(product.price_per_kg, grams) }] : [];
  });

  return (
    <section id="builder" className="bg-yellow">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-start gap-x-[72px] gap-y-10 px-6 py-[clamp(48px,6vw,80px)]">
        <form onSubmit={build} className="min-w-0 flex-[1_1_320px]">
          <h2 className="font-display text-[clamp(34px,4vw,50px)] leading-[1.1]">Tell us the festival, we’ll fill the box</h2>
          <p className="mt-3.5 mb-6 max-w-[32em] text-[19px]">
            Say how many people are coming and what you want to spend. AI picks the sweets and weights, and we keep the total inside your budget.
          </p>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <label>Festival
              <input name="festival" list="festivals" required maxLength={40} defaultValue="Diwali" className="field" />
              <datalist id="festivals">{festivals.map((name) => <option key={name} value={name} />)}</datalist>
            </label>
            <label>People
              <input name="people" type="number" required min={1} max={200} defaultValue={12} className="field" />
            </label>
            <label>Budget in ₹
              <input name="budget" type="number" required min={1} max={200000} defaultValue={1500} className="field" />
            </label>
          </div>
          <button type="submit" disabled={pending} className="btn min-h-[52px] bg-plum px-7 text-lg text-white">
            {pending ? "Building your box" : "Build my box"}
          </button>
        </form>

        <div aria-live="polite" className="min-w-0 flex-[1_1_320px] rounded-xl bg-white px-7 py-6">
          {error && <p className="text-[19px] font-bold">{error}</p>}
          {!box && !error && <p className="text-[19px]">Your box will show here, with each sweet, its weight and the total.</p>}
          {box && (
            <>
              <h3 className="text-[22px] leading-tight font-bold">{box.festival} box for {box.people}</h3>
              <p className="mt-1 mb-2.5 text-plum-soft">{box.byAi ? `Mix chosen by AI. ${box.note}` : box.note}</p>
              <ul>
                {rows.map(({ product, grams, price }) => (
                  <li key={product.id} className="flex items-center gap-3.5 border-b border-[#e7d7df] py-2">
                    <Photo src={product.image} width={96} className="h-11 w-11 rounded-md" />
                    <span className="flex-1">{product.name}, {formatWeight(grams)}</span>
                    <span className="font-bold">{formatPrice(price)}</span>
                  </li>
                ))}
              </ul>
              <p className="flex justify-between gap-4 py-4 text-xl font-bold">
                <span>{formatWeight(rows.reduce((sum, row) => sum + row.grams, 0))} in all</span>
                <span>{formatPrice(rows.reduce((sum, row) => sum + row.price, 0))}</span>
              </p>
              <AddButton items={box.mix.flatMap((item) => toPacks(item.productId, item.grams))} label="Add all to cart" describe={`${box.festival} box`} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
