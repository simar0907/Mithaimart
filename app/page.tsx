import { BoxBuilder } from "@/components/box-builder";
import { FestivalBoxes } from "@/components/festival-boxes";
import { Offers } from "@/components/offers";
import { ProductList, type TypeFilter } from "@/components/product-list";
import { Shop3D } from "@/components/shop-3d/shop-3d";
import { StoreMessage } from "@/components/store-message";
import { getStore } from "@/lib/get-store";
import { todayInIndia } from "@/lib/store-rules";

// Runs on the server each time someone opens the page.
export default async function HomePage({ searchParams }: PageProps<"/">) {
  const { type } = await searchParams;
  const startType: TypeFilter = type === "sweet" || type === "namkeen" ? type : "all";
  const store = await getStore();

  if (!store) {
    return <StoreMessage title="We can’t show the sweets right now" text="The product list did not load. Wait a minute, then refresh this page." />;
  }
  return (
    <>
      <Shop3D products={store.products} boxes={store.boxes} today={todayInIndia()} />
      <ProductList key={startType} products={store.products} startType={startType} />
      {store.boxes.length > 0 && <FestivalBoxes boxes={store.boxes} />}
      <BoxBuilder products={store.products} festivals={store.boxes.map((box) => box.festival)} />
      <Offers />
    </>
  );
}
