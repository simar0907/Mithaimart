import { AdminNav } from "@/components/admin-nav";
import { ProductForm } from "@/components/product-form";

import { requireAdmin } from "@/lib/auth";


export default async function NewProductPage() {
  await requireAdmin("/admin/products/new");

  return (
    <div className="page">
      <AdminNav title="Add a product" />
      <ProductForm />
    </div>
  );
}
