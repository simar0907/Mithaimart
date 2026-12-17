import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { StoreMessage } from "@/components/store-message";
import { requireUser } from "@/lib/auth";
import { getCart } from "@/lib/cart";
import { bestBefore, formatWeight, todayInIndia } from "@/lib/store-rules";

export const metadata: Metadata = { title: "Check out | MithaiMart" };

export default async function CheckoutPage() {
  const profile = await requireUser("/checkout");
  const lines = await getCart();
  if (!lines) return <StoreMessage title="We can’t open checkout right now" text="Your cart is safe. Wait a minute, then refresh this page." />;
  if (lines.length === 0) redirect("/cart");
  const today = todayInIndia();

  return (
    <div className="page">
      <h1 className="title mb-7">Check out</h1>
      <CheckoutForm name={profile.name} lines={lines.map(({ grams, price, quantity }) => ({ grams, price, quantity }))}>
        <h2 className="mb-2 text-[22px] font-bold">Your order</h2>
        <ul className="mb-4 grid gap-2.5 border-b-2 border-plum pb-4">
          {lines.map((line) => (
            <li key={line.id}>
              <span className="font-bold">{line.quantity} × {line.name}, {formatWeight(line.grams)}</span>
              <span className="block text-[15px]">Best before {bestBefore(today, line.shelfLifeDays)}</span>
            </li>
          ))}
        </ul>
      </CheckoutForm>
    </div>
  );
}
