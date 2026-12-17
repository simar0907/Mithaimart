import type { BoxItem, FestivalBox } from "./types";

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

// Sample formula for the box builder. AI replaces this later.
// Aims for about 100 g a person, in 250 g packs, and never goes over the budget.
export function buildSampleBox(box: FestivalBox, people: number, budget: number) {
  const packsWanted = Math.max(2, Math.ceil((people * 100) / 250));
  const picked = new Map<number, BoxItem>();
  let packs = 0;
  let total = 0;
  let skipped = 0;

  for (let i = 0; packs < packsWanted && skipped < box.items.length; i++) {
    const { product } = box.items[i % box.items.length];
    const price = priceFor(product.price_per_kg, 250);
    if (total + price > budget) {
      skipped++;
      continue;
    }
    picked.set(product.id, { product, grams: (picked.get(product.id)?.grams ?? 0) + 250 });
    total += price;
    packs++;
    skipped = 0;
  }
  return { festival: box.festival, people, items: [...picked.values()], grams: packs * 250, total };
}
