import "server-only";
import { cache } from "react";
import { getProfile } from "./auth";
import { boxShelfLife, priceFor } from "./store-rules";
import { getStore } from "./get-store";
import { createClient } from "./supabase/server";

export type CartLine = {
  id: number;
  name: string;
  image: string;
  href: string | null;
  grams: number;
  price: number;
  quantity: number;
  shelfLifeDays: number;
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

  return rows.flatMap((row): CartLine[] => {
    const product = store.products.find((p) => p.id === row.product_id);
    if (product && row.grams) {
      return [{
        id: row.id, name: product.name, image: product.image, href: `/products/${product.slug}`, grams: row.grams,
        price: priceFor(product.price_per_kg, row.grams), quantity: row.quantity, shelfLifeDays: product.shelf_life_days,
      }];
    }
    const box = store.boxes.find((b) => b.id === row.box_id);
    if (!box) return [];
    return [{
      id: row.id, name: box.name, image: box.image, href: null, grams: box.items.reduce((sum, item) => sum + item.grams, 0),
      price: box.price, quantity: row.quantity, shelfLifeDays: boxShelfLife(box.items),
    }];
  });
}
