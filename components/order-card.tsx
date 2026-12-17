import Link from "next/link";
import type { Order } from "@/lib/orders";
import { formatDate, formatPrice, formatWeight } from "@/lib/store-rules";
import { Totals } from "./totals";

const STATUS: Record<string, string> = { placed: "Placed", packed: "Packed", delivered: "Delivered" };

// One order, used in order history, on the order page and in admin.
export function OrderCard({ order, showAddress = false, linkToOrder = false, children }: { order: Order; showAddress?: boolean; linkToOrder?: boolean; children?: React.ReactNode }) {
  return (
    <article className="rounded-xl border-2 border-plum">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b-2 border-plum px-6 py-4">
        <h2 className="text-[22px] font-bold">{linkToOrder ? <Link href={`/orders/${order.id}`} className="link">Order {order.id}</Link> : `Order ${order.id}`}</h2>
        <p>{formatDate(order.order_date)}</p>
        <p className="rounded-md bg-yellow-tile px-3 py-1 font-bold">{STATUS[order.status]}</p>
      </header>
      <div className="grid gap-x-12 gap-y-6 px-6 py-5 md:grid-cols-[1fr_320px]">
        <div>
          <ul className="grid gap-3">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4">
                <span><strong>{item.quantity} × {item.name}, {formatWeight(item.grams)}</strong>
                  <span className="block">Best before {formatDate(item.best_before)}</span>
                </span>
                <span className="font-bold">{formatPrice(item.line_total)}</span>
              </li>
            ))}
          </ul>
          {order.gift_wrap && (
            <p className="mt-5 rounded-lg bg-green-tile px-4 py-3 break-words">
              <strong>Gift wrapped.</strong> {order.gift_message ? `Message: “${order.gift_message}”` : "No message."}
            </p>
          )}
          {showAddress && (
            <p className="mt-5 break-words"><strong>Deliver to</strong><br />{order.full_name}, {order.phone}<br />{order.address}, {order.city} {order.pincode}</p>
          )}
        </div>
        <div>
          <Totals grams={order.total_grams} subtotal={order.subtotal} discount={order.discount} giftFee={order.gift_wrap_fee} total={order.total} />
          {children}
        </div>
      </div>
    </article>
  );
}
