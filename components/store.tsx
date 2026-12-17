"use client";

import { useState } from "react";
import type { FestivalBox, Product } from "@/lib/types";
import { BoxBuilder } from "./box-builder";
import { FestivalBoxes } from "./festival-boxes";
import { Footer } from "./footer";
import { Header } from "./header";
import { HeroBox } from "./hero-box";
import { Offers } from "./offers";
import { ProductList, type TypeFilter } from "./product-list";

type Props = { products: Product[]; boxes: FestivalBox[]; today: string };

// Holds what the header and the sections share: the cart count, the search and the type filter.
export function Store({ products, boxes, today }: Props) {
  const [cartCount, setCartCount] = useState(0);
  const [search, setSearch] = useState("");
  const [type, setType] = useState<TypeFilter>("all");

  // Only counts for now. The cart table is connected in a later step.
  const addToCart = () => setCartCount((count) => count + 1);

  return (
    <>
      <Header cartCount={cartCount} search={search} onSearch={setSearch} onPickType={setType} />
      <main>
        <HeroBox products={products} today={today} onAdd={addToCart} />
        <ProductList products={products} search={search} type={type} onType={setType} onAdd={addToCart} />
        {boxes.length > 0 && (
          <>
            <FestivalBoxes boxes={boxes} onAdd={addToCart} />
            <BoxBuilder boxes={boxes} />
          </>
        )}
        <Offers />
      </main>
      <Footer />
    </>
  );
}
