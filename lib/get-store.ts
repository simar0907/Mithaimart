import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";
import type { FestivalBox, Product } from "./types";

const PRODUCT_FIELDS = "id, slug, name, type, region, place, shelf_life_days, price_per_kg, stock_grams, image";

// Reads products, boxes and box_items from Supabase. Returns null if they cannot be loaded.
export const getStore = cache(async (): Promise<{ products: Product[]; boxes: FestivalBox[] } | null> => {
  try {
    const supabase = await createClient();
    const [products, boxes, boxItems] = await Promise.all([
      supabase.from("products").select(PRODUCT_FIELDS).order("id").returns<Product[]>(),
      supabase.from("boxes").select("id, slug, name, festival, price, image").order("id"),
      supabase.from("box_items").select("box_id, product_id, grams").order("product_id"),
    ]);

    const error = products.error ?? boxes.error ?? boxItems.error;
    if (error) throw new Error(error.message);
    if (!products.data?.length) throw new Error("The products table is empty.");

    const productById = new Map(products.data.map((product) => [product.id, product]));
    return {
      products: products.data,
      boxes: (boxes.data ?? [])
        .map((box) => ({
          ...box,
          items: (boxItems.data ?? []).flatMap((item) => {
            const product = productById.get(item.product_id);
            return item.box_id === box.id && product ? [{ grams: item.grams, product }] : [];
          }),
        }))
        .filter((box) => box.items.length > 0),
    };
  } catch (error) {
    // Let Next.js handle its own signals, such as "this page needs cookies".
    if (error && typeof error === "object" && "digest" in error) throw error;
    console.error("Could not load the store:", error instanceof Error ? error.message : error);
    return null;
  }
});
