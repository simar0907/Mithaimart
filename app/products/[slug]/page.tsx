import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductBuy } from "@/components/product-buy";
import { Reviews } from "@/components/reviews";
import { StoreMessage } from "@/components/store-message";
import { SweetArt } from "@/components/sweet-art";
import { getStore } from "@/lib/get-store";
import { todayInIndia } from "@/lib/store-rules";

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = (await getStore())?.products.find((p) => p.slug === slug);
  return { title: `${product?.name ?? "Product"} | MithaiMart` };
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const store = await getStore();
  if (!store) return <StoreMessage title="We can’t show this right now" text="The product did not load. Wait a minute, then refresh this page." />;
  const product = store.products.find((p) => p.slug === slug);
  if (!product) notFound();

  return (
    <div className="page">
      <p className="mb-5"><Link href="/#counter" className="link">All sweets and namkeen</Link></p>
      <div className="grid items-center gap-x-[72px] gap-y-8 md:grid-cols-2">
        <div className={`flex aspect-[5/4] items-center justify-center rounded-xl ${product.type === "sweet" ? "bg-green-tile" : "bg-yellow-tile"}`}>
          <SweetArt src={product.image} size={360} className="h-[76%] w-[62%] object-contain" />
        </div>
        <div>
          <h1 className="title">{product.name}</h1>
          <p className="mt-2 mb-6 text-[19px] text-plum-soft">
            {product.type === "sweet" ? "Sweet" : "Namkeen"} from {product.place || `${product.region} India`}
          </p>
          <ProductBuy product={product} today={todayInIndia()} />
        </div>
      </div>
      <Reviews productId={product.id} slug={product.slug} />
    </div>
  );
}
