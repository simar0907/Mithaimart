import { boxPhotos, boxShelfLife, formatPrice, formatWeight } from "@/lib/store-rules";
import type { FestivalBox } from "@/lib/types";
import { AddButton } from "./add-button";
import { BoxPhoto } from "./photo";

export function FestivalBoxes({ boxes }: { boxes: FestivalBox[] }) {
  return (
    <section id="boxes" className="bg-green-tile">
      <div className="mx-auto max-w-[1240px] px-6 py-[clamp(48px,6vw,80px)]">
        <h2 className="font-display text-[clamp(34px,4vw,50px)] leading-[1.1]">Festival boxes</h2>
        <p className="mt-3 mb-8 max-w-[36em] text-[19px]">
          Each box is a fixed mix. Its best-before date follows the sweet that keeps the shortest.
        </p>
        <ul className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          {boxes.map((box) => {
            const inStock = box.items.every((item) => item.product.stock_grams >= item.grams);
            return (
              <li key={box.id} className="flex flex-col">
                <BoxPhoto photos={boxPhotos(box)} width={240} className="w-full rounded-xl" />
                <h3 className="mt-4 mb-1 text-[22px] leading-tight font-bold">{box.name}</h3>
                <p className="mb-3.5">
                  {box.items.map((item) => `${item.product.name} ${formatWeight(item.grams)}`).join(", ")}
                </p>
                <div className="mt-auto flex items-center justify-between gap-2">
                  <p>
                    <span className="text-[22px] font-bold">{formatPrice(box.price)}</span>{" "}
                    <span className="text-[15px]">keeps {boxShelfLife(box.items)} days</span>
                  </p>
                  {inStock ? (
                    <AddButton items={[{ boxId: box.id }]} describe={box.name} />
                  ) : (
                    <p className="font-bold">Sold out</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
