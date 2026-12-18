import type { BoxItem, FestivalBox, Product } from "./types";

export const WEIGHTS = [250, 500, 1000];

// Price = price per kg x grams / 1000.
export const priceFor = (pricePerKg: number, grams: number) => (pricePerKg * grams) / 1000;

export const formatPrice = (rupees: number) =>
  "₹" + rupees.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export const formatWeight = (grams: number) => (grams >= 1000 ? `${grams / 1000} kg` : `${grams} g`);

// Today's date in India, as YYYY-MM-DD.
export const todayInIndia = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

// Best before = today + shelf life.
export function bestBefore(today: string, shelfLifeDays: number) {
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + shelfLifeDays);
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}

// A box keeps only as long as the sweet that keeps the shortest.
export const boxShelfLife = (items: BoxItem[]) => Math.min(...items.map((item) => item.product.shelf_life_days));

// A box without its own photo shows four photos of what is inside, one for each quarter of its weight.
export const COLLAGE = "collage";
export function boxPhotos(box: FestivalBox) {
  if (box.image !== COLLAGE) return [box.image];
  const parts = box.items.flatMap((item) => Array<string>(Math.max(1, Math.round(item.grams / 250))).fill(item.product.image));
  const names = box.items.length >= 4 ? box.items.map((item) => item.product.image) : parts;
  return [0, 1, 2, 3].map((i) => names[i % names.length]);
}

export const BULK_LIMIT_GRAMS = 5000;
export const GIFT_WRAP_FEE = 49;
export const MAX_GIFT_MESSAGE = 150;

// Shown in the cart and at checkout. The database works it all out again when the order is placed.
export function orderTotals(lines: { grams: number; price: number; quantity: number }[], giftWrap = false) {
  const grams = lines.reduce((sum, line) => sum + line.grams * line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  // Above 5 kg gets 10% off. Exactly 5 kg does not.
  const discount = grams > BULK_LIMIT_GRAMS ? Math.round(subtotal * 10) / 100 : 0;
  const giftFee = giftWrap ? GIFT_WRAP_FEE : 0;
  return { grams, subtotal, discount, giftFee, total: subtotal - discount + giftFee };
}

export const formatDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export type Mix = { productId: number; grams: number }[];

const mixPrice = (mix: Mix, products: Product[]) =>
  mix.reduce((sum, item) => sum + priceFor(products.find((p) => p.id === item.productId)!.price_per_kg, item.grams), 0);

// Takes out 250 g at a time, from the costliest sweet, until the box fits the budget.
export function fitBudget(mix: Mix, products: Product[], budget: number): Mix {
  let fitted = mix;
  while (fitted.length > 0 && mixPrice(fitted, products) > budget) {
    const kgPrice = (id: number) => products.find((p) => p.id === id)!.price_per_kg;
    const costliest = fitted.reduce((a, b) => (kgPrice(b.productId) > kgPrice(a.productId) ? b : a));
    fitted = fitted
      .map((item) => (item === costliest ? { ...item, grams: item.grams - 250 } : item))
      .filter((item) => item.grams > 0);
  }
  return fitted;
}

// Used when AI is not available. About 100 g a person, in 250 g packs, never over the budget.
export function formulaMix(choices: Product[], people: number, budget: number): Mix {
  const packsWanted = Math.max(2, Math.ceil((people * 100) / 250));
  const grams = new Map<number, number>();
  let packs = 0;
  let total = 0;
  let skipped = 0;

  for (let i = 0; packs < packsWanted && skipped < choices.length; i++) {
    const product = choices[i % choices.length];
    const price = priceFor(product.price_per_kg, 250);
    const next = (grams.get(product.id) ?? 0) + 250;
    if (total + price > budget || next > product.stock_grams) {
      skipped++;
      continue;
    }
    grams.set(product.id, next);
    total += price;
    packs++;
    skipped = 0;
  }
  return [...grams].map(([productId, weight]) => ({ productId, grams: weight }));
}
