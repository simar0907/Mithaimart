"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../auth";
import { COLLAGE } from "../store-rules";
import { createClient } from "../supabase/server";
import { friendlyError, text, type ActionResult } from "./result";

const TYPES = ["sweet", "namkeen"];
const REGIONS = ["North", "West", "East", "South"];
const STATUSES = ["placed", "packed", "delivered"];

const makeSlug = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// A photo from this site, or a link to one.
const chosenImage = (form: FormData) => text(form, "photo_link") || text(form, "image");
const imageIsFine = (image: string) => image === COLLAGE || /^\/photos\/[a-z0-9-]+\.jpg$/.test(image) || /^https:\/\/\S+$/.test(image);

// Catches links to a web page that has a photo on it, instead of the photo itself.
async function opensAPhoto(image: string) {
  if (!image.startsWith("https://")) return true;
  try {
    const reply = await fetch(image, { signal: AbortSignal.timeout(8000), headers: { Accept: "image/*" } });
    await reply.body?.cancel();
    return reply.ok && Boolean(reply.headers.get("content-type")?.startsWith("image/"));
  } catch {
    return false;
  }
}
const NOT_A_PHOTO = "That link does not open a photo. Right-click the photo, choose Copy image address, and paste that.";

export async function saveProduct(form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = Number(form.get("id")) || null;
  const product = {
    name: text(form, "name"), type: text(form, "type"), region: text(form, "region"), place: text(form, "place"),
    shelf_life_days: Number(form.get("shelf_life_days")), price_per_kg: Number(form.get("price_per_kg")),
    stock_grams: Math.round(Number(form.get("stock_kg")) * 1000), image: chosenImage(form),
  };
  if (!product.name || product.name.length > 80 || !makeSlug(product.name)) return { error: "Enter a product name in English letters." };
  if (!TYPES.includes(product.type) || !REGIONS.includes(product.region)) return { error: "Choose a type and a region." };
  if (!Number.isInteger(product.shelf_life_days) || product.shelf_life_days < 1 || product.shelf_life_days > 3650) return { error: "Enter the shelf life in whole days." };
  if (!(product.price_per_kg > 0 && product.price_per_kg < 1000000)) return { error: "Enter a price per kg above ₹0." };
  if (!(product.stock_grams >= 0 && product.stock_grams <= 10000000)) return { error: "Enter the stock in kg, from 0 to 10,000." };
  if (!imageIsFine(product.image)) return { error: "Choose a photo, or paste a photo link that starts with https://" };
  if (!(await opensAPhoto(product.image))) return { error: NOT_A_PHOTO };

  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from("products").update(product).eq("id", id).select("id")
    : await supabase.from("products").insert({ ...product, slug: makeSlug(product.name) }).select("id");
  if (error?.code === "23505") return { error: "A product with this name already exists." };
  if (error) return { error: friendlyError(error, "We could not save the product. Try again.") };
  if (!data?.length) return { error: "That product does not exist." };

  revalidatePath("/", "layout");
  redirect("/admin?saved=product");
}

export async function saveBox(form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const name = text(form, "name");
  const festival = text(form, "festival");
  const price = Number(form.get("price"));
  const image = chosenImage(form);
  const weights = form.getAll("item_grams").map(Number);
  const items = form.getAll("item_product").map(Number)
    .map((productId, i) => ({ product_id: productId, grams: weights[i] }))
    .filter((item) => item.product_id > 0);

  if (!name || name.length > 80 || !makeSlug(name) || !festival || festival.length > 40) return { error: "Enter a box name and a festival." };
  if (!(price > 0 && price < 1000000)) return { error: "Enter a price above ₹0." };
  if (!imageIsFine(image)) return { error: "Choose a photo, or paste a photo link that starts with https://" };
  if (!(await opensAPhoto(image))) return { error: NOT_A_PHOTO };
  if (items.length === 0) return { error: "Add at least one sweet to the box." };
  if (items.some((item) => !Number.isInteger(item.grams) || item.grams < 50 || item.grams > 10000)) return { error: "Enter 50 to 10,000 g for each sweet." };
  if (new Set(items.map((item) => item.product_id)).size < items.length) return { error: "A sweet is in the box twice. Put its full weight on one line." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_box", {
    p_id: Number(form.get("id")) || null, p_slug: makeSlug(name), p_name: name, p_festival: festival,
    p_price: price, p_image: image, p_items: items,
  });
  if (error?.code === "23505") return { error: "A box with this name already exists." };
  if (error) return { error: friendlyError(error, "We could not save the box. Try again.") };

  revalidatePath("/", "layout");
  redirect("/admin?saved=box");
}

export async function setOrderStatus(form: FormData): Promise<ActionResult> {
  await requireAdmin();
  const status = text(form, "status");
  if (!STATUSES.includes(status)) return { error: "Choose a status." };
  const supabase = await createClient();
  const { error } = await supabase.from("orders").update({ status }).eq("id", Number(form.get("id")));
  if (error) return { error: friendlyError(error, "We could not update the order. Try again.") };
  revalidatePath("/", "layout");
  return { message: "Saved." };
}
