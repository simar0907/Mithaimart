import type { Metadata } from "next";
import Link from "next/link";
import { CartLines } from "@/components/cart-lines";
import { StoreMessage } from "@/components/store-message";
import { Totals } from "@/components/totals";
import { requireUser } from "@/lib/auth";
import { getCart } from "@/lib/cart";
import { BULK_LIMIT_GRAMS, formatWeight, orderTotals } from "@/lib/store-rules";

export const metadata: Metadata = { title: "Your cart | MithaiMart" };

export default async function CartPage() {
  await requireUser("/cart");
  const lines = await getCart();
  if (!lines) return <StoreMessage title="We can’t show your cart right now" text="Your cart is safe. Wait a minute, then refresh this page." />;

  if (lines.length === 0) {
    return (
      <div className="page">
        <h1 className="title">Your cart is empty</h1>
        <p className="mt-3 mb-6 text-[19px]">Pick a sweet and a weight to start.</p>
        <Link href="/#counter" className="btn-pink">See the sweets</Link>
      </div>
    );
  }
  const totals = orderTotals(lines);
  return (
    <div className="page">
      <h1 className="title mb-4">Your cart</h1>
      <div className="grid items-start gap-x-[56px] gap-y-8 lg:grid-cols-[1fr_360px]">
        <CartLines lines={lines} />
        <div className="rounded-xl bg-green-tile px-6 py-5">
          <Totals {...totals} />
          {totals.discount === 0 && (
            <p className="mt-3 text-[15px]">
              {totals.grams === BULK_LIMIT_GRAMS ? "Add any sweet to get 10% off." : `Add more than ${formatWeight(BULK_LIMIT_GRAMS - totals.grams)} to get 10% off.`}
            </p>
          )}
          {lines.some((line) => line.shortOf.length > 0) ? (
            <p className="mt-5 font-bold">Some sweets have run low. Lower the quantity or remove them to check out.</p>
          ) : (
            <Link href="/checkout" className="btn-pink mt-5 w-full">Check out</Link>
          )}
        </div>
      </div>
    </div>
  );
}
