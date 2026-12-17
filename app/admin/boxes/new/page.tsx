import { AdminNav } from "@/components/admin-nav";
import { BoxForm } from "@/components/box-form";
import { StoreMessage } from "@/components/store-message";
import { requireAdmin } from "@/lib/auth";
import { getStore } from "@/lib/get-store";

export default async function NewBoxPage() {
  await requireAdmin("/admin/boxes/new");
  const store = await getStore();
  if (!store) return <StoreMessage title="We can’t show the products right now" text="Wait a minute, then refresh this page." />;
  return (
    <div className="page">
      <AdminNav title="Add a box" />
      <BoxForm products={store.products} />
    </div>
  );
}
