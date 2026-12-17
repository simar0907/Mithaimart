import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin-nav";
import { BoxForm } from "@/components/box-form";
import { StoreMessage } from "@/components/store-message";
import { requireAdmin } from "@/lib/auth";
import { getStore } from "@/lib/get-store";

export default async function EditBoxPage({ params }: PageProps<"/admin/boxes/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const store = await getStore();
  if (!store) return <StoreMessage title="We can’t show this right now" text="Wait a minute, then refresh this page." />;
  const box = store.boxes.find((item) => String(item.id) === id);
  if (!box) notFound();
  return (
    <div className="page">
      <AdminNav title={`Edit ${box.name}`} />
      <BoxForm box={box} products={store.products} />
    </div>
  );
}
