import "server-only";
import { cache } from "react";
import { getProfile } from "./auth";
import { boxPhotos, boxShelfLife, formatWeight, priceFor } from "./store-rules";
import { getStore } from "./get-store";
import { createClient } from "./supabase/server";
import type { Product } from "./types";

export type CartLine = {
  id: number;
  name: string;
  photos: string[];
  href: string | null;
  grams: number;
  price: number;
  quantity: number;
  shelfLifeDays: number;
  shortOf: string[]; // Sweets in this line that we no longer have enough of.
};

type CartRow = { id: number; product_id: number | null; box_id: number | null; grams: number | null; quantity: number };

// How many packs and boxes are in the cart, for the number in the header.
export const getCartCount = cache(async () => {
  if (!(await getProfile())) return 0;
  const supabase = await createClient();
  const { data } = await supabase.from("cart_items").select("quantity").returns<{ quantity: number }[]>();
  return (data ?? []).reduce((sum, row) => sum + row.quantity, 0);
});

// The logged-in user's cart, with today's prices. The database only returns their own rows.
export async function getCart(): Promise<CartLine[] | null> {
  const supabase = await createClient();
  const [{ data: rows, error }, store] = await Promise.all([
    supabase.from("cart_items").select("id, product_id, box_id, grams, quantity").order("id").returns<CartRow[]>(),
    getStore(),
  ]);
  if (error || !store) return null;

  // Everything in the cart, added up by sweet, including what is inside boxes.
  const needed = new Map<number, number>();
  const need = (productId: number, grams: number) => needed.set(productId, (needed.get(productId) ?? 0) + grams);
  for (const row of rows) {
    if (row.product_id && row.grams) need(row.product_id, row.grams * row.quantity);
    store.boxes.find((b) => b.id === row.box_id)?.items.forEach((item) => need(item.product.id, item.grams * row.quantity));
  }
  const isShort = (product: Product) => (needed.get(product.id) ?? 0) > product.stock_grams;

  return rows.flatMap((row): CartLine[] => {
    const product = store.products.find((p) => p.id === row.product_id);
    if (product && row.grams) {
      return [{
        id: row.id, name: product.name, photos: [product.image], href: `/products/${product.slug}`, grams: row.grams,
        price: priceFor(product.price_per_kg, row.grams), quantity: row.quantity, shelfLifeDays: product.shelf_life_days,
        shortOf: isShort(product) ? [`${product.name}, ${formatWeight(product.stock_grams)} left`] : [],
      }];
    }
    const box = store.boxes.find((b) => b.id === row.box_id);
    if (!box) return [];
    return [{
      id: row.id, name: box.name, photos: boxPhotos(box), href: null, grams: box.items.reduce((sum, item) => sum + item.grams, 0),
      price: box.price, quantity: row.quantity, shelfLifeDays: boxShelfLife(box.items),
      shortOf: box.items.filter((item) => isShort(item.product)).map((item) => `${item.product.name}, ${formatWeight(item.product.stock_grams)} left`),
    }];
  });
}
