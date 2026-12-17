import type { Metadata } from "next";
import Link from "next/link";
import { OrderCard } from "@/components/order-card";
import { requireUser } from "@/lib/auth";
import { getOrders } from "@/lib/orders";

export const metadata: Metadata = { title: "My orders | MithaiMart" };

export default async function OrdersPage() {
  const profile = await requireUser("/orders");
  const orders = await getOrders({ userId: profile.id });

  return (
    <div className="page">
      <h1 className="title mb-7">My orders</h1>
      {orders.length === 0 ? (
        <>
          <p className="mb-6 text-[19px]">You have not ordered anything yet.</p>
          <Link href="/#counter" className="btn-pink">See the sweets</Link>
        </>
      ) : (
        <div className="grid gap-7">{orders.map((order) => <OrderCard key={order.id} order={order} linkToOrder />)}</div>
      )}
    </div>
  );
}
