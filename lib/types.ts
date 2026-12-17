export type Product = {
  id: number;
  slug: string;
  name: string;
  type: "sweet" | "namkeen";
  region: "North" | "West" | "East" | "South";
  place: string;
  shelf_life_days: number;
  price_per_kg: number;
  stock_grams: number;
  image: string;
};

export type BoxItem = { grams: number; product: Product };

export type FestivalBox = {
  id: number;
  slug: string;
  name: string;
  festival: string;
  price: number;
  image: string;
  items: BoxItem[];
};
