import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderCard } from "@/components/order-card";
import { requireUser } from "@/lib/auth";
import { getOrders } from "@/lib/orders";

export const metadata: Metadata = { title: "Your order | MithaiMart" };

export default async function OrderPage({ params, searchParams }: PageProps<"/orders/[id]">) {
  const { id } = await params;
  const profile = await requireUser(`/orders/${encodeURIComponent(id)}`);
  const orderId = /^\d{1,15}$/.test(id) ? Number(id) : 0;
  // Asking for someone else's order finds nothing, so it looks the same as an order that does not exist.
  const [order] = orderId ? await getOrders({ orderId, userId: profile.role === "admin" ? undefined : profile.id }) : [];
  if (!order) notFound();

  return (
    <div className="page">
      <h1 className="title mb-3">{(await searchParams).placed ? "Your order is placed" : "Your order"}</h1>
      <p className="mb-7"><Link href="/orders" className="link">See all my orders</Link></p>
      <OrderCard order={order} showAddress />
    </div>
  );
}
