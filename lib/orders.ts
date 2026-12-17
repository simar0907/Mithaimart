import "server-only";
import { createClient } from "./supabase/server";

export type OrderItem = {
  id: number; order_id: number; name: string; grams: number; quantity: number;
  unit_price: number; line_total: number; best_before: string;
};

export type Order = {
  id: number; user_id: string; full_name: string; phone: string; address: string; city: string; pincode: string;
  total_grams: number; subtotal: number; discount: number; gift_wrap: boolean; gift_wrap_fee: number;
  gift_message: string | null; total: number; status: string; order_date: string; items: OrderItem[];
};

const ORDER_FIELDS =
  "id, user_id, full_name, phone, address, city, pincode, total_grams, subtotal, discount, gift_wrap, gift_wrap_fee, gift_message, total, status, order_date";

// Shoppers get their own orders. Admins can ask for everyone's. The database enforces both.
export async function getOrders(filter: { userId?: string; orderId?: number }): Promise<Order[]> {
  const supabase = await createClient();
  let query = supabase.from("orders").select(ORDER_FIELDS).order("id", { ascending: false }).limit(100);
  if (filter.userId) query = query.eq("user_id", filter.userId);
  if (filter.orderId) query = query.eq("id", filter.orderId);
  const { data: orders, error } = await query.returns<Omit<Order, "items">[]>();
  if (error) throw new Error(error.message);
  if (orders.length === 0) return [];

  const { data: items, error: itemsError } = await supabase
    .from("order_items")
    .select("id, order_id, name, grams, quantity, unit_price, line_total, best_before")
    .in("order_id", orders.map((order) => order.id))
    .order("id")
    .returns<OrderItem[]>();
  if (itemsError) throw new Error(itemsError.message);
  return orders.map((order) => ({ ...order, items: items.filter((item) => item.order_id === order.id) }));
}
