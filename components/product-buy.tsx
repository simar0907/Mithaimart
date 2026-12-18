"use client";

import { useState } from "react";
import { bestBefore, formatPrice, formatWeight, priceFor, WEIGHTS } from "@/lib/store-rules";
import type { Product } from "@/lib/types";
import { AddButton } from "./add-button";
import { ChoiceButton } from "./choice-button";
import { QuantityPicker } from "./quantity-picker";

export function ProductBuy({ product, today }: { product: Product; today: string }) {
  const [grams, setGrams] = useState(500);
  const [quantity, setQuantity] = useState(1);
  const price = priceFor(product.price_per_kg, grams);
  const packsLeft = Math.min(50, Math.floor(product.stock_grams / grams));

  function pickWeight(weight: number) {
    setGrams(weight);
    setQuantity(Math.max(1, Math.min(quantity, Math.floor(product.stock_grams / weight))));
  }

  return (
    <>
      <div role="group" aria-label="Weight" className="flex flex-wrap gap-2.5 font-bold">
        {WEIGHTS.map((weight) => (
          <ChoiceButton key={weight} selected={weight === grams} onClick={() => pickWeight(weight)}>{formatWeight(weight)}</ChoiceButton>
        ))}
      </div>
      <p aria-live="polite" className="mt-5 text-[34px] leading-tight font-bold">
        {formatPrice(price * quantity)}{" "}
        <span className="text-[17px] font-normal text-plum-soft">{formatPrice(product.price_per_kg)} a kg</span>
      </p>
      <p className="mt-2 text-[19px]">Order today, best before <strong>{bestBefore(today, product.shelf_life_days)}</strong>. Keeps {product.shelf_life_days} days.</p>
      {product.stock_grams > 0 && product.stock_grams < 5000 && <p className="mt-2 font-bold text-pink">Only {formatWeight(product.stock_grams)} left</p>}
      {packsLeft > 0 ? (
        <div className="mt-6 flex flex-wrap items-start gap-3">
          <QuantityPicker quantity={quantity} min={1} max={packsLeft} onChange={setQuantity} name={product.name} />
          <AddButton items={[{ productId: product.id, grams, quantity }]} label="Add to cart" describe={`${quantity} × ${formatWeight(grams)} ${product.name}`} className="btn-pink px-7" />
        </div>
      ) : (
        <p className="mt-6 text-[19px] font-bold">{product.stock_grams > 0 ? "Not enough left for this weight. Try a smaller one." : "Sold out."}</p>
      )}
    </>
  );
}
