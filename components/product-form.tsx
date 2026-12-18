import { saveProduct } from "@/lib/actions/admin";
import photos from "@/lib/photos.json";
import type { Product } from "@/lib/types";
import { ActionForm } from "./action-form";
import { ImageField } from "./image-field";

export function ProductForm({ product }: { product?: Product }) {
  return (
    <ActionForm action={saveProduct} submitLabel={product ? "Save product" : "Add product"} pendingLabel="Saving" className="grid max-w-[760px] gap-5">
      {product && <input type="hidden" name="id" value={product.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="font-bold">Name<input name="name" required maxLength={80} defaultValue={product?.name} className="field" /></label>
        <label className="font-bold">Place it comes from<input name="place" maxLength={80} defaultValue={product?.place} className="field" /></label>
        <label className="font-bold">Type
          <select name="type" defaultValue={product?.type ?? "sweet"} className="field"><option value="sweet">Sweet</option><option value="namkeen">Namkeen</option></select>
        </label>
        <label className="font-bold">Region
          <select name="region" defaultValue={product?.region ?? "North"} className="field">{["North", "West", "East", "South"].map((region) => <option key={region}>{region}</option>)}</select>
        </label>
        <label className="font-bold">Price per kg in ₹<input name="price_per_kg" type="number" required min={1} step="0.01" defaultValue={product?.price_per_kg} className="field" /></label>
        <label className="font-bold">Shelf life in days<input name="shelf_life_days" type="number" required min={1} max={3650} defaultValue={product?.shelf_life_days} className="field" /></label>
        <label className="font-bold">Stock in kg<input name="stock_kg" type="number" required min={0} step="0.001" defaultValue={product ? product.stock_grams / 1000 : undefined} className="field" /></label>
        <ImageField current={product?.image ?? ""} photos={photos.map(({ slug, name }) => ({ name, path: `/photos/${slug}.jpg` }))} />
      </div>
    </ActionForm>
  );
}
