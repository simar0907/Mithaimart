"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getProfile } from "../auth";
import { MAX_GIFT_MESSAGE } from "../store-rules";
import { createClient } from "../supabase/server";
import { friendlyError, text, type ActionResult } from "./result";

// The fake payment comes first. Only if it succeeds do we ask the database to place the order.
export async function placeOrder(form: FormData): Promise<ActionResult> {
  if (!(await getProfile())) redirect("/login?next=/checkout");

  const phone = text(form, "phone").replace(/[\s-]/g, "");
  const message = text(form, "gift_message");
  if (!/^(\+91)?[6-9]\d{9}$/.test(phone)) return { error: "Enter a 10-digit Indian mobile number." };
  if (message.length > MAX_GIFT_MESSAGE) return { error: "Keep the gift message to 150 characters." };
  if (form.get("payment") !== "success") return { error: "The demo payment failed. Nothing was ordered and your cart is safe." };

  const supabase = await createClient();
  const { data: orderId, error } = await supabase.rpc("place_order", {
    p_full_name: text(form, "full_name"), p_phone: phone, p_address: text(form, "address"),
    p_city: text(form, "city"), p_pincode: text(form, "pincode"),
    p_gift_wrap: form.get("gift_wrap") === "on", p_gift_message: message || null,
  });
  if (error) return { error: friendlyError(error, "We could not place the order. Your cart is safe. Try again.") };

  revalidatePath("/", "layout");
  redirect(`/orders/${orderId}?placed=1`);
}

// Turns the browser's location into a city and pincode, using OpenStreetMap.
export async function findAddress(latitude: number, longitude: number): Promise<{ city: string; pincode: string } | { error: string }> {
  if (!(await getProfile())) return { error: "Log in first." };
  const inRange = Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
  if (!inRange) return { error: "We could not read your location. Type your city and pincode." };
  try {
    const url = `${process.env.GEOCODER_URL || "https://nominatim.openstreetmap.org"}/reverse?format=jsonv2&addressdetails=1&accept-language=en&lat=${latitude}&lon=${longitude}`;
    const reply = await fetch(url, {
      headers: { "User-Agent": "MithaiMart student project (github.com/simar0907/Mithaimart)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!reply.ok) throw new Error(`Status ${reply.status}`);
    const { address = {} } = (await reply.json()) as { address?: Record<string, string> };
    const city = address.city ?? address.town ?? address.village ?? address.municipality ?? address.county ?? address.state_district ?? "";
    const pincode = (address.postcode ?? "").replace(/\s/g, "");
    if (!city && !pincode) return { error: "We could not find an address there. Type your city and pincode." };
    return { city, pincode: /^[1-9]\d{5}$/.test(pincode) ? pincode : "" };
  } catch (error) {
    console.error("Location lookup failed:", error instanceof Error ? error.message : error);
    return { error: "The location service did not answer. Type your city and pincode." };
  }
}
