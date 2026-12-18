"use client";

import { useState } from "react";
import { bestBefore, formatPrice, formatWeight, priceFor, WEIGHTS } from "@/lib/store-rules";
import type { Product } from "@/lib/types";
import { AddButton } from "./add-button";
import { ChoiceButton } from "./choice-button";
import { Photo } from "./photo";

const FEATURED = ["kaju-katli", "motichoor-laddoo", "jalebi", "kesar-peda", "chakli"];
const SPACES = 4; // Each space holds 250 g, so a full box is 1 kg.

export function HeroBox({ products, today }: { products: Product[]; today: string }) {
  const featured = products.filter((product) => FEATURED.includes(product.slug));
  const choices = featured.length > 0 ? featured : products.slice(0, 5);
  const [productId, setProductId] = useState(choices[0].id);
  const [grams, setGrams] = useState(500);

  const product = choices.find((choice) => choice.id === productId) ?? choices[0];
  const filled = (grams / 1000) * SPACES;
  const readings = [
    ["Weight", formatWeight(grams), ""],
    ["Price", formatPrice(priceFor(product.price_per_kg, grams)), "text-yellow"],
    ["Best before", bestBefore(today, product.shelf_life_days), ""],
  ];

  return (
    <section className="bg-pink text-white">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-[72px] gap-y-12 px-6 pt-[clamp(20px,4vw,56px)] pb-[clamp(48px,6vw,84px)]">
        <div className="min-w-0 flex-[1_1_320px]">
          <h1 className="font-display text-[clamp(44px,5.4vw,72px)] leading-[1.08]">Fresh mithai, weighed for you</h1>
          <p className="mt-5 mb-8 max-w-[30em] text-xl">
            Pick a sweet and a weight. You see the price and the best-before date before you pay.
          </p>
          <div role="group" aria-label="Sweet" className="mb-5 flex flex-wrap gap-2.5">
            {choices.map((choice) => (
              <ChoiceButton key={choice.id} onPink selected={choice.id === product.id} onClick={() => setProductId(choice.id)}>
                <Photo src={choice.image} width={96} className="h-9 w-9 rounded-md" /> {choice.name}
              </ChoiceButton>
            ))}
          </div>
          <div className="flex flex-wrap gap-2.5">
            <div role="group" aria-label="Weight" className="flex gap-2.5 text-lg font-bold">
              {WEIGHTS.map((weight) => (
                <ChoiceButton key={weight} onPink selected={weight === grams} onClick={() => setGrams(weight)}>
                  {formatWeight(weight)}
                </ChoiceButton>
              ))}
            </div>
            <AddButton items={[{ productId: product.id, grams }]} label="Add to cart" describe={`${formatWeight(grams)} ${product.name}`}
              className="btn min-h-[52px] bg-yellow px-7 text-lg text-plum" />
          </div>
        </div>

        <div className="mx-auto max-w-[540px] min-w-0 flex-[1_1_320px]">
          <div role="img" aria-label={`A box holding ${formatWeight(grams)} of ${product.name}`} className="mx-[7%] rounded-[14px] bg-yellow p-[4.5%]">
            <div className="grid grid-cols-2 gap-2 rounded-[5px] bg-white p-[3%]">
              {Array.from({ length: SPACES }, (_, space) => (
                <div key={space} className="aspect-[6/5] overflow-hidden rounded-[4px] bg-[#f6e9ef]">
                  {space < filled && <Photo src={product.image} first className="h-full w-full" />}
                </div>
              ))}
            </div>
          </div>
          <div className="h-3 rounded-md bg-[#dde3e8]" />
          <dl aria-live="polite" className="mx-[4%] flex justify-between gap-3 rounded-b-[14px] bg-plum px-6 py-5">
            {readings.map(([label, value, colour]) => (
              <div key={label}>
                <dt className="text-[15px] text-[#f3cfdf]">{label}</dt>
                <dd className={`text-[clamp(20px,2.4vw,30px)] leading-tight font-bold ${colour}`}>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
