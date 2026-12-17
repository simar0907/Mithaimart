import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin-nav";
import { ProductForm } from "@/components/product-form";
import { StoreMessage } from "@/components/store-message";
import { requireAdmin } from "@/lib/auth";
import { getStore } from "@/lib/get-store";

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const store = await getStore();
  if (!store) return <StoreMessage title="We can’t show this right now" text="Wait a minute, then refresh this page." />;
  const product = store.products.find((item) => String(item.id) === id);
  if (!product) notFound();
  return (
    <div className="page">
      <AdminNav title={`Edit ${product.name}`} />
      <ProductForm product={product} />
    </div>
  );
}
