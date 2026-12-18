import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin-nav";
import { StoreMessage } from "@/components/store-message";
import { BoxPhoto, Photo } from "@/components/photo";
import { requireAdmin } from "@/lib/auth";
import { getStore } from "@/lib/get-store";
import { boxPhotos, formatPrice, formatWeight } from "@/lib/store-rules";

export const metadata: Metadata = { title: "Admin | MithaiMart" };

const cell = "px-3 py-2.5";

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const store = await getStore();
  if (!store) return <StoreMessage title="We can’t show the products right now" text="Wait a minute, then refresh this page." />;
  const { saved } = await searchParams;

  return (
    <div className="page">
      <AdminNav title="Products and boxes" />
      {(saved === "product" || saved === "box") && <p role="status" className="mb-6 rounded-lg bg-green-tile px-4 py-3 font-bold">The {saved} is saved and shows on the store.</p>}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[24px] font-bold">{store.products.length} products</h2>
        <Link href="/admin/products/new" className="btn-pink">Add product</Link>
      </div>
      <div className="mb-12 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left">
          <thead className="border-b-2 border-plum"><tr>{["Product", "Type", "Region", "Shelf life", "Price per kg", "Stock", ""].map((head) => <th key={head} scope="col" className={cell}>{head || <span className="sr-only">Edit</span>}</th>)}</tr></thead>
          <tbody>
            {store.products.map((product) => (
              <tr key={product.id} className="border-b border-[#e7d7df]">
                <td className={cell}><span className="flex items-center gap-3 font-bold"><Photo src={product.image} width={96} className="h-10 w-10 rounded-md" />{product.name}</span></td>
                <td className={cell}>{product.type === "sweet" ? "Sweet" : "Namkeen"}</td>
                <td className={cell}>{product.region}</td>
                <td className={cell}>{product.shelf_life_days} days</td>
                <td className={cell}>{formatPrice(product.price_per_kg)}</td>
                <td className={cell}>{product.stock_grams < 1000 ? <strong>{formatWeight(product.stock_grams)}, low</strong> : formatWeight(product.stock_grams)}</td>
                <td className={cell}><Link href={`/admin/products/${product.id}`} aria-label={`Edit ${product.name}`} className="link inline-flex min-h-11 items-center">Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[24px] font-bold">{store.boxes.length} festival boxes</h2>
        <Link href="/admin/boxes/new" className="btn-pink">Add box</Link>
      </div>
      <ul>
        {store.boxes.map((box) => (
          <li key={box.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-[#e7d7df] py-3">
            <BoxPhoto photos={boxPhotos(box)} width={96} className="h-14 w-14 rounded-md" />
            <span className="min-w-[200px] flex-1"><strong>{box.name}</strong><span className="block">{box.items.map((item) => `${item.product.name} ${formatWeight(item.grams)}`).join(", ")}</span></span>
            <strong>{formatPrice(box.price)}</strong>
            <Link href={`/admin/boxes/${box.id}`} aria-label={`Edit ${box.name}`} className="link inline-flex min-h-11 items-center">Edit</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
