"use client";

import { useRef, useState } from "react";
import { findAddress, placeOrder } from "@/lib/actions/checkout";
import { formatPrice, GIFT_WRAP_FEE, MAX_GIFT_MESSAGE, orderTotals } from "@/lib/store-rules";
import { ActionForm } from "./action-form";
import { Totals } from "./totals";

type Props = { name: string; lines: { grams: number; price: number; quantity: number }[]; children: React.ReactNode };

export function CheckoutForm({ name, lines, children }: Props) {
  const [giftWrap, setGiftWrap] = useState(false);
  const [message, setMessage] = useState("");
  const [locationNote, setLocationNote] = useState("");
  const [finding, setFinding] = useState(false);
  const city = useRef<HTMLInputElement>(null);
  const pincode = useRef<HTMLInputElement>(null);
  const totals = orderTotals(lines, giftWrap);

  function fillFromLocation() {
    if (!navigator.geolocation) return setLocationNote("This browser cannot share a location. Type your city and pincode.");
    setFinding(true);
    setLocationNote("");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const found = await findAddress(coords.latitude, coords.longitude).catch(() => ({ error: "The location service did not answer. Type your city and pincode." }));
        setFinding(false);
        if ("error" in found) return setLocationNote(found.error);
        if (city.current) city.current.value = found.city;
        if (pincode.current) pincode.current.value = found.pincode;
        setLocationNote(found.pincode ? "Filled in from your location. Check that it is right." : "We found your city but not the pincode. Type it in.");
      },
      () => {
        setFinding(false);
        setLocationNote("Location is blocked or unavailable. Type your city and pincode.");
      },
      { timeout: 10000 },
    );
  }

  return (
    <ActionForm action={placeOrder} submitLabel={`Pay ${formatPrice(totals.total)} (demo)`} pendingLabel="Placing your order" className="grid gap-8">
      <div className="grid items-start gap-x-[56px] gap-y-8 lg:grid-cols-[1fr_400px]">
        <div className="grid gap-8">
          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-3 text-[24px] font-bold">Where should it go?</legend>
            <label className="font-bold">Full name<input name="full_name" required maxLength={100} defaultValue={name} autoComplete="name" className="field" /></label>
            <label className="font-bold">Mobile number<input name="phone" type="tel" required autoComplete="tel" placeholder="98765 43210" className="field" /></label>
            <label className="font-bold sm:col-span-2">Address<input name="address" required maxLength={300} autoComplete="street-address" className="field" /></label>
            <div className="sm:col-span-2">
              <button type="button" onClick={fillFromLocation} disabled={finding} className="btn-line">{finding ? "Finding you" : "Use my location"}</button>
              <p role="status" className="mt-2 text-[15px]">{locationNote}</p>
            </div>
            <label className="font-bold">City<input ref={city} name="city" required maxLength={80} autoComplete="address-level2" className="field" /></label>
            <label className="font-bold">Pincode<input ref={pincode} name="pincode" required inputMode="numeric" pattern="[1-9][0-9]{5}" title="6 digits, such as 411001" autoComplete="postal-code" className="field" /></label>
            <p className="text-[15px] text-plum-soft sm:col-span-2">Location lookup uses © OpenStreetMap contributors.</p>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-[24px] font-bold">Is it a gift?</legend>
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" name="gift_wrap" checked={giftWrap} onChange={(event) => setGiftWrap(event.target.checked)} className="h-5 w-5 accent-pink" />
              Add gift wrap for {formatPrice(GIFT_WRAP_FEE)}
            </label>
            {giftWrap && (
              <label className="mt-2 block font-bold">Gift message (optional)
                <textarea name="gift_message" rows={3} maxLength={MAX_GIFT_MESSAGE} value={message} onChange={(event) => setMessage(event.target.value)} className="field h-auto py-2" />
                <span className="text-[15px] font-normal">{MAX_GIFT_MESSAGE - message.length} characters left</span>
              </label>
            )}
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-[24px] font-bold">Demo payment</legend>
            <p className="mb-1">No real money moves. Choose how the payment should go.</p>
            <label className="flex min-h-11 items-center gap-3"><input type="radio" name="payment" value="success" defaultChecked className="h-5 w-5 accent-pink" /> Payment goes through</label>
            <label className="flex min-h-11 items-center gap-3"><input type="radio" name="payment" value="fail" className="h-5 w-5 accent-pink" /> Payment fails</label>
          </fieldset>
        </div>
        <div className="rounded-xl bg-green-tile px-6 py-5">
          {children}
          <Totals {...totals} />
        </div>
      </div>
    </ActionForm>
  );
}
