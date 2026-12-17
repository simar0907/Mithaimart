import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { AdminNav } from "@/components/admin-nav";
import { OrderCard } from "@/components/order-card";
import { setOrderStatus } from "@/lib/actions/admin";
import { requireAdmin } from "@/lib/auth";
import { getOrders } from "@/lib/orders";

export const metadata: Metadata = { title: "Orders | MithaiMart admin" };

export default async function AdminOrdersPage() {
  await requireAdmin("/admin/orders");
  const orders = await getOrders({});
  return (
    <div className="page">
      <AdminNav title="Orders" />
      {orders.length === 0 && <p className="text-[19px]">No orders yet. New ones show here.</p>}
      <div className="grid gap-7">
        {orders.map((order) => (
          <OrderCard key={order.id} order={order} showAddress>
            <ActionForm action={setOrderStatus} submitLabel="Save status" pendingLabel="Saving" className="mt-5 grid gap-3" buttonClass="btn-line">
              <input type="hidden" name="id" value={order.id} />
              <label className="font-bold">Status
                <select name="status" defaultValue={order.status} className="field"><option value="placed">Placed</option><option value="packed">Packed</option><option value="delivered">Delivered</option></select>
              </label>
            </ActionForm>
          </OrderCard>
        ))}
      </div>
    </div>
  );
}
