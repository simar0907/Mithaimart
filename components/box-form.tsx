"use client";

import { useState } from "react";
import { saveBox } from "@/lib/actions/admin";
import { COLLAGE } from "@/lib/store-rules";
import type { FestivalBox, Product } from "@/lib/types";
import { ActionForm } from "./action-form";
import { ImageField } from "./image-field";

type Row = { key: number; productId: number; grams: number };

export function BoxForm({ box, products }: { box?: FestivalBox; products: Product[] }) {
  const [rows, setRows] = useState<Row[]>(
    box ? box.items.map((item, key) => ({ key, productId: item.product.id, grams: item.grams })) : [{ key: 0, productId: 0, grams: 250 }],
  );
  const addRow = () => setRows([...rows, { key: Math.max(-1, ...rows.map((row) => row.key)) + 1, productId: 0, grams: 250 }]);

  return (
    <ActionForm action={saveBox} submitLabel={box ? "Save box" : "Add box"} pendingLabel="Saving" className="grid max-w-[760px] gap-5">
      {box && <input type="hidden" name="id" value={box.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="font-bold">Box name<input name="name" required maxLength={80} defaultValue={box?.name} className="field" /></label>
        <label className="font-bold">Festival<input name="festival" required maxLength={40} defaultValue={box?.festival} className="field" /></label>
        <label className="font-bold">Price in ₹<input name="price" type="number" required min={1} step="0.01" defaultValue={box?.price} className="field" /></label>
        <ImageField current={box?.image ?? ""} photos={[{ name: "Photos of what is inside", path: COLLAGE }]} />
      </div>
      <fieldset>
        <legend className="mb-2 text-[22px] font-bold">What is in the box</legend>
        {rows.map((row) => (
          <div key={row.key} className="mb-3 flex flex-wrap items-end gap-3">
            <label className="min-w-[180px] flex-1 font-bold">Sweet or namkeen
              <select name="item_product" required defaultValue={row.productId || ""} className="field">
                <option value="" disabled>Choose one</option>
                {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </select>
            </label>
            <label className="w-[120px] font-bold">Grams<input name="item_grams" type="number" required min={50} max={10000} step={50} defaultValue={row.grams} className="field" /></label>
            <button type="button" disabled={rows.length === 1} onClick={() => setRows(rows.filter((other) => other.key !== row.key))} className="btn-line h-[50px]">Remove</button>
          </div>
        ))}
        <button type="button" onClick={addRow} className="btn-line mt-1">Add another sweet</button>
      </fieldset>
    </ActionForm>
  );
}
