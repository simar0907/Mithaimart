"use server";

import { revalidatePath } from "next/cache";
import { getProfile } from "../auth";
import { WEIGHTS } from "../store-rules";
import { createClient } from "../supabase/server";
import { friendlyError, type ActionResult } from "./result";

const MAX_QUANTITY = 50;

export type CartItem = { productId: number; grams: number; quantity?: number } | { boxId: number; quantity?: number };

// The database adds the rows and checks the stock, counting every pack size and box already in the cart.
// If one item is not available, nothing is added.
export async function addToCart(items: CartItem[]): Promise<ActionResult> {
  if (!(await getProfile())) return { needsLogin: true };
  if (!Array.isArray(items) || items.length === 0 || items.length > 40) return { error: "There is nothing to add." };

  const rows = items.map((item) => ({ quantity: item.quantity ?? 1, ...("productId" in item ? { product_id: item.productId, grams: item.grams } : { box_id: item.boxId }) }));
  for (const row of rows) {
    if (!Number.isInteger(row.quantity) || row.quantity < 1 || row.quantity > MAX_QUANTITY) return { error: "Choose a quantity from 1 to 50." };
    if ("grams" in row && !WEIGHTS.includes(row.grams)) return { error: "Choose 250 g, 500 g or 1 kg." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_to_cart", { p_items: rows });
  if (error?.code === "23514") return { error: "You can have up to 50 of one pack in your cart." };
  if (error) return { error: friendlyError(error, "We could not add that to your cart. Try again.") };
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
