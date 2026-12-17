import { useState } from "react";
import { formatPrice, formatWeight, priceFor, WEIGHTS } from "@/lib/store-rules";
import type { Product } from "@/lib/types";
import { ChoiceButton } from "./choice-button";
import { SweetArt } from "./sweet-art";

export type TypeFilter = "all" | Product["type"];

const TYPES: [TypeFilter, string][] = [["all", "All"], ["sweet", "Sweets"], ["namkeen", "Namkeen"]];
const REGIONS = ["North", "West", "East", "South"];

type Props = {
  products: Product[];
  search: string;
  type: TypeFilter;
  onType: (type: TypeFilter) => void;
  onAdd: () => void;
};

export function ProductList({ products, search, type, onType, onAdd }: Props) {
  const [region, setRegion] = useState("all");
  const [grams, setGrams] = useState(500);

  const words = search.trim().toLowerCase();
  const shown = products.filter(
    (product) =>
      (type === "all" || product.type === type) &&
      (region === "all" || product.region === region) &&
      `${product.name} ${product.place}`.toLowerCase().includes(words),
  );

  return (
    <section id="counter" className="mx-auto max-w-[1240px] px-6 py-[clamp(48px,6vw,80px)]">
      <h2 className="mb-5 font-display text-[clamp(34px,4vw,50px)] leading-[1.1]">At the counter today</h2>
      <div className="mb-4 flex flex-wrap gap-x-9 gap-y-3.5">
        <div role="group" aria-label="Type" className="flex flex-wrap gap-2">
          {TYPES.map(([value, label]) => (
            <ChoiceButton key={value} selected={type === value} onClick={() => onType(value)}>{label}</ChoiceButton>
          ))}
        </div>
        <label className="flex items-center gap-2.5">
          Region
          <select value={region} onChange={(event) => setRegion(event.target.value)} className="h-11 rounded-lg border-2 border-plum bg-white px-3">
            <option value="all">All India</option>
            {REGIONS.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <div role="group" aria-label="Show prices for" className="flex flex-wrap items-center gap-2">
          <span>Prices for</span>
          {WEIGHTS.map((weight) => (
            <ChoiceButton key={weight} selected={grams === weight} onClick={() => setGrams(weight)}>{formatWeight(weight)}</ChoiceButton>
          ))}
        </div>
      </div>
      <p role="status" className="mb-7 text-plum-soft">
        {shown.length === 0
          ? "Nothing matches. Try another name, or choose All and All India."
          : `${shown.length} ${shown.length === 1 ? "product" : "products"}`}
      </p>
      <ul className="grid grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-3 lg:grid-cols-4">
        {shown.map((product) => (
          <li key={product.id} className="flex min-w-0 flex-col">
            <div className={`flex aspect-[5/4] items-center justify-center rounded-[10px] ${product.type === "sweet" ? "bg-green-tile" : "bg-yellow-tile"}`}>
              <SweetArt src={product.image} size={160} className="h-[76%] w-[58%]" />
            </div>
            <h3 className="mt-3.5 text-[21px] leading-tight font-bold">{product.name}</h3>
            <p className="mt-0.5 mb-3 text-plum-soft">From {product.place}. Keeps {product.shelf_life_days} days.</p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
              <p className="text-[22px] font-bold">
                {formatPrice(priceFor(product.price_per_kg, grams))}{" "}
                <span className="text-[15px] font-normal text-plum-soft">for {formatWeight(grams)}</span>
              </p>
              {product.stock_grams >= grams ? (
                <button type="button" onClick={onAdd} aria-label={`Add ${formatWeight(grams)} ${product.name} to cart`}
                  className="min-h-11 rounded-lg bg-pink px-[18px] font-bold text-white">Add</button>
              ) : (
                <p className="flex min-h-11 items-center font-bold">Sold out</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
