import { Suspense } from "react";
import { connection } from "next/server";
import { Store } from "@/components/store";
import { StoreMessage } from "@/components/store-message";
import { getStore } from "@/lib/get-store";
import { todayInIndia } from "@/lib/store-rules";

export default function HomePage() {
  return (
    <Suspense fallback={<StoreMessage title="Opening the counter" text="Loading today’s sweets." />}>
      <HomeContent />
    </Suspense>
  );
}

// Runs on the server each time someone opens the page.
async function HomeContent() {
  await connection();
  const store = await getStore();

  if (!store) {
    return (
      <StoreMessage
        title="We can’t show the sweets right now"
        text="The product list did not load. Wait a minute, then refresh this page."
      />
    );
  }
  return <Store products={store.products} boxes={store.boxes} today={todayInIndia()} />;
}
