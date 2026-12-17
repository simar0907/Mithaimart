import { useState } from "react";
import { buildSampleBox, formatPrice, formatWeight, priceFor } from "@/lib/store-rules";
import type { FestivalBox } from "@/lib/types";
import { SweetArt } from "./sweet-art";

const field = "mt-1 h-[50px] w-full rounded-lg border-2 border-plum bg-white px-3";

// Uses the sample formula in lib/store-rules.ts. AI replaces it in a later step.
export function BoxBuilder({ boxes }: { boxes: FestivalBox[] }) {
  const [boxId, setBoxId] = useState(boxes[0].id);
  const [people, setPeople] = useState("12");
  const [budget, setBudget] = useState("1500");
  const [result, setResult] = useState(() => buildSampleBox(boxes[0], 12, 1500));

  function build(event: React.FormEvent) {
    event.preventDefault();
    const box = boxes.find((choice) => choice.id === boxId) ?? boxes[0];
    setResult(buildSampleBox(box, Number(people), Number(budget)));
  }

  return (
    <section id="builder" className="bg-yellow">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-start gap-x-[72px] gap-y-10 px-6 py-[clamp(48px,6vw,80px)]">
        <form onSubmit={build} className="min-w-0 flex-[1_1_320px]">
          <h2 className="font-display text-[clamp(34px,4vw,50px)] leading-[1.1]">Tell us the festival, we’ll fill the box</h2>
          <p className="mt-3.5 mb-6 max-w-[32em] text-[19px]">
            Say how many people are coming and what you want to spend. We pick the sweets and weights, and keep the total inside your budget.
          </p>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <label>Festival
              <select value={boxId} onChange={(event) => setBoxId(Number(event.target.value))} className={field}>
                {boxes.map((box) => <option key={box.id} value={box.id}>{box.festival}</option>)}
              </select>
            </label>
            <label>People
              <input type="number" required min={1} max={200} value={people} onChange={(event) => setPeople(event.target.value)} className={field} />
            </label>
            <label>Budget in ₹
              <input type="number" required min={1} value={budget} onChange={(event) => setBudget(event.target.value)} className={field} />
            </label>
          </div>
          <button type="submit" className="min-h-[52px] rounded-lg bg-plum px-7 text-lg font-bold text-white">Build my box</button>
        </form>

        <div aria-live="polite" className="min-w-0 flex-[1_1_320px] rounded-xl bg-white px-7 py-6">
          {result.items.length === 0 ? (
            <p className="text-[19px] font-bold">That budget is too small for a box. Try ₹300 or more.</p>
          ) : (
            <>
              <h3 className="mb-2.5 text-[22px] leading-tight font-bold">
                Sample {result.festival} box for {result.people}
              </h3>
              <ul>
                {result.items.map(({ product, grams }) => (
                  <li key={product.id} className="flex items-center gap-3.5 border-b border-[#e7d7df] py-2">
                    <SweetArt src={product.image} size={44} />
                    <span className="flex-1">{product.name}, {formatWeight(grams)}</span>
                    <span className="font-bold">{formatPrice(priceFor(product.price_per_kg, grams))}</span>
                  </li>
                ))}
              </ul>
              <p className="flex justify-between gap-4 pt-4 text-xl font-bold">
                <span>{formatWeight(result.grams)} in all</span>
                <span>{formatPrice(result.total)}</span>
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
