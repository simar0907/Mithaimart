"use server";

import { revalidatePath } from "next/cache";
import { getProfile } from "../auth";
import { WEIGHTS } from "../store-rules";
import { createClient } from "../supabase/server";
import { friendlyError, type ActionResult } from "./result";

const MAX_QUANTITY = 50;

export type CartItem = { productId: number; grams: number; quantity?: number } | { boxId: number; quantity?: number };

// If the item is already in the cart, its quantity goes up. If not, a new row is added to cart_items.
export async function addToCart(items: CartItem[]): Promise<ActionResult> {
  const profile = await getProfile();
  if (!profile) return { needsLogin: true };
  if (!Array.isArray(items) || items.length === 0 || items.length > 40) return { error: "There is nothing to add." };

  const supabase = await createClient();
  for (const item of items) {
    const quantity = item.quantity ?? 1;
    const isProduct = "productId" in item;
    const id = isProduct ? item.productId : item.boxId;
    if (!Number.isInteger(id) || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) return { error: "Choose a quantity from 1 to 50." };
    if (isProduct && !WEIGHTS.includes(item.grams)) return { error: "Choose 250 g, 500 g or 1 kg." };

    const row = isProduct ? { product_id: id, box_id: null, grams: item.grams } : { product_id: null, box_id: id, grams: null };
    let search = supabase.from("cart_items").select("id, quantity").eq(isProduct ? "product_id" : "box_id", id);
    if (isProduct) search = search.eq("grams", item.grams);
    const { data: existing, error: searchError } = await search.maybeSingle<{ id: number; quantity: number }>();
    if (searchError) return { error: friendlyError(searchError, "We could not update your cart. Try again.") };

    const total = (existing?.quantity ?? 0) + quantity;
    if (total > MAX_QUANTITY) return { error: "You can have up to 50 of one pack in your cart." };
    if (isProduct) {
      const { data: product } = await supabase.from("products").select("stock_grams").eq("id", id).maybeSingle<{ stock_grams: number }>();
      if (!product || product.stock_grams < total * item.grams) return { error: "There is not enough left in stock." };
    }

    const { error } = existing
      ? await supabase.from("cart_items").update({ quantity: total }).eq("id", existing.id)
      : await supabase.from("cart_items").insert({ ...row, quantity, user_id: profile.id });
    if (error) return { error: friendlyError(error, "We could not add that to your cart. Try again.") };
  }
  revalidatePath("/", "layout");
  return { message: "Added to your cart." };
}

// Quantity 0 takes the row out. The database only lets people change their own rows.
export async function setQuantity(id: number, quantity: number): Promise<ActionResult> {
  if (!(await getProfile())) return { needsLogin: true };
  if (!Number.isInteger(id) || !Number.isInteger(quantity) || quantity < 0 || quantity > MAX_QUANTITY) return { error: "Choose a quantity from 1 to 50." };

  const supabase = await createClient();
  const { error } = quantity === 0
    ? await supabase.from("cart_items").delete().eq("id", id)
    : await supabase.from("cart_items").update({ quantity }).eq("id", id);
  if (error) return { error: friendlyError(error, "We could not update your cart. Try again.") };
  revalidatePath("/", "layout");
}
