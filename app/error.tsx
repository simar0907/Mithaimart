"use client";

import { StoreMessage } from "@/components/store-message";

export default function ErrorPage() {
  return (
    <StoreMessage title="This page did not load" text="Wait a minute, then try again. Your cart is safe.">
      <button type="button" onClick={() => window.location.reload()} className="btn mt-6 bg-yellow text-plum">Try again</button>
    </StoreMessage>
  );
}
