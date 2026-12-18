"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { bestBefore, boxPhotos, boxShelfLife, formatPrice, formatWeight, priceFor, WEIGHTS } from "@/lib/store-rules";
import type { FestivalBox, Product } from "@/lib/types";
import { AddButton } from "../add-button";
import { ChoiceButton } from "../choice-button";
import { HeroBox } from "../hero-box";
import { BoxPhoto, Photo } from "../photo";
import type { createShop, Stop } from "./scene";

const REGIONS = ["North", "West", "East", "South"] as const;

type Props = { products: Product[]; boxes: FestivalBox[]; today: string };

// The 3D shop and its controls. Everything in the 3D picture can also be done with the buttons below it.
export function Shop3D({ products, boxes, today }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shop = useRef<ReturnType<typeof createShop> | null>(null);
  // Adding to the cart sends this page fresh data. The 3D shop keeps what it opened with, so it never restarts mid-visit.
  const [shelves] = useState({ products, boxes });
  const counterButtons = useRef<HTMLDivElement>(null);
  const enterButton = useRef<HTMLButtonElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [stop, setStop] = useState<Stop>("outside");
  const [chosenId, setChosenId] = useState<number | null>(null);
  const [grams, setGrams] = useState(500);

  function go(nextStop: Stop, productId: number | null = null) {
    setStop(nextStop);
    setChosenId(productId);
  }

  useEffect(() => {
    shop.current?.show(stop, chosenId);
  }, [stop, chosenId, status]);

  // The button that was pressed goes away at the door, so keyboard users are moved to the next one.
  const wasOutside = useRef(true);
  useEffect(() => {
    const outside = stop === "outside";
    if (outside === wasOutside.current) return;
    wasOutside.current = outside;
    (outside ? enterButton.current : counterButtons.current?.querySelector("button"))?.focus({ preventScroll: true });
  }, [stop]);

  // The 3D code is large, so it loads after the page is ready.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [{ createShop }] = await Promise.all([import("./scene"), Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, 3000))])]);
        const signFont = getComputedStyle(document.documentElement).getPropertyValue("--font-yatra");
        if (signFont) await document.fonts.load(`60px ${signFont}`, "MithaiMart").catch(() => {});
        if (cancelled || !canvas.current) return;
        shop.current = createShop({
          canvas: canvas.current,
          products: shelves.products,
          boxes: shelves.boxes,
          calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onPickDoor: () => go("inside"),
          onPickBoxes: () => go("boxes"),
          onPickProduct: (id) => {
            const product = shelves.products.find((item) => item.id === id);
            if (product) go(product.region, id);
          },
        });
        setStatus("ready");
      } catch (error) {
        console.error("The 3D shop could not start:", error);
        if (!cancelled) setStatus("unavailable");
      }
    })();
    return () => {
      cancelled = true;
      shop.current?.dispose();
      shop.current = null;
    };
  }, [shelves]);

  // Old devices without 3D get the simple homepage top instead.
  if (status === "unavailable") return <HeroBox products={products} today={today} />;

  const here = products
    .filter((product) => product.region === stop)
    .sort((a, b) => (a.type === b.type ? a.id - b.id : a.type === "sweet" ? -1 : 1));
  const chosen = products.find((product) => product.id === chosenId);

  return (
    <section aria-label="Walk through the shop" className="flex h-[calc(100svh-76px)] min-h-[560px] flex-col bg-plum text-white max-lg:h-[calc(100svh-172px)]">
      <div className="relative min-h-0 flex-1 bg-[#bfe0ee]">
        <canvas ref={canvas} role="img" aria-label={stop === "outside" ? "The front of the MithaiMart shop" : "Inside the MithaiMart shop"} className="absolute inset-0 h-full w-full" />
        {status === "loading" && <p role="status" className="absolute inset-x-0 top-6 text-center text-xl font-bold text-plum">Setting up the shop</p>}

        {chosen && (
          <div aria-live="polite" className="absolute inset-x-3 bottom-3 rounded-xl bg-white p-4 text-plum sm:inset-x-auto sm:top-1/2 sm:right-6 sm:bottom-auto sm:w-[320px] sm:-translate-y-1/2 sm:p-5">
            <div className="flex items-center gap-4 sm:block">
              <Photo src={chosen.image} width={320} className="h-20 w-24 shrink-0 rounded-lg sm:h-[150px] sm:w-full" />
              <div className="min-w-0 sm:mt-3">
                <h2 className="text-[22px] leading-tight font-bold">{chosen.name}</h2>
                <p className="text-[15px] text-plum-soft">
                  {chosen.type === "sweet" ? "Sweet" : "Namkeen"} from {chosen.place || `${chosen.region} India`}. Best before {bestBefore(today, chosen.shelf_life_days)} if you order today.
                </p>
              </div>
            </div>
            <div role="group" aria-label="Weight" className="mt-3 flex gap-2 font-bold">
              {WEIGHTS.map((weight) => (
                <ChoiceButton key={weight} selected={weight === grams} onClick={() => setGrams(weight)}>{formatWeight(weight)}</ChoiceButton>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-[26px] font-bold">{formatPrice(priceFor(chosen.price_per_kg, grams))}</p>
              {chosen.stock_grams >= grams
                ? <AddButton key={`${chosen.id}-${grams}`} items={[{ productId: chosen.id, grams }]} label="Add to cart" describe={`${formatWeight(grams)} ${chosen.name}`} />
                : <p className="font-bold">Not enough left</p>}
            </div>
            <p className="mt-2 flex justify-between gap-3">
              <Link href={`/products/${chosen.slug}`} className="link flex min-h-11 items-center">See reviews</Link>
              <button type="button" onClick={() => go(stop)} className="link min-h-11">Back to the counter</button>
            </p>
          </div>
        )}
      </div>

      {stop === "outside" ? (
        <div className="bg-pink">
          <div className="mx-auto flex w-full max-w-[1240px] flex-wrap items-center justify-between gap-x-10 gap-y-4 px-6 py-5">
            <div>
              <h1 className="font-display text-[clamp(30px,4vw,50px)] leading-[1.08]">Fresh mithai, weighed for you</h1>
              <p className="mt-1.5 text-[19px]">Step in and pick from the North, West, East and South counters.</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <button ref={enterButton} type="button" onClick={() => go("inside")} className="btn min-h-[52px] bg-yellow px-7 text-lg text-plum">Enter the shop</button>
              <a href="#counter" className="flex min-h-11 items-center underline underline-offset-4">See the full list</a>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-pink">
          <div className="mx-auto w-full max-w-[1240px] px-6 py-4">
            <div ref={counterButtons} role="group" aria-label="Counters" className="flex gap-2.5 overflow-x-auto p-1 [scrollbar-color:#ffffff99_transparent] [scrollbar-width:thin]">
              {REGIONS.map((region) => (
                <ChoiceButton key={region} onPink selected={stop === region} onClick={() => go(region)}>{region}</ChoiceButton>
              ))}
              {boxes.length > 0 && <ChoiceButton onPink selected={stop === "boxes"} onClick={() => go("boxes")}><span className="whitespace-nowrap">Festival boxes</span></ChoiceButton>}
              <ChoiceButton onPink selected={false} onClick={() => go("outside")}><span className="whitespace-nowrap">Step outside</span></ChoiceButton>
            </div>

            {stop === "inside" && <p className="px-1 pt-3 text-[19px]">Welcome in. Choose a counter, or tap any sweet you can see.</p>}
            {here.length > 0 && (
              <ul aria-label={`${stop} counter`} className="relative mt-2 flex gap-2.5 overflow-x-auto p-1 [scrollbar-color:#ffffff99_transparent] [scrollbar-width:thin]">
                {here.map((product) => (
                  <li key={product.id} className="shrink-0">
                    <button type="button" aria-pressed={product.id === chosenId} onClick={() => go(product.region, product.id)}
                      className={`flex min-h-[60px] items-center gap-3 rounded-lg py-1.5 pr-4 pl-1.5 text-left ${product.id === chosenId ? "bg-yellow text-plum" : "bg-white text-plum"}`}>
                      <Photo src={product.image} width={96} className="h-12 w-12 rounded-md" />
                      <span className="whitespace-nowrap"><span className="block leading-tight font-bold">{product.name}</span>
                        <span className="text-[15px]">{product.type === "sweet" ? "Sweet" : "Namkeen"}, {formatPrice(priceFor(product.price_per_kg, 500))} for 500 g</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {stop === "boxes" && (
              <ul aria-label="Festival boxes" className="relative mt-2 flex gap-2.5 overflow-x-auto p-1 [scrollbar-color:#ffffff99_transparent] [scrollbar-width:thin]">
                {boxes.map((box) => (
                  <li key={box.id} className="flex shrink-0 items-center gap-3 rounded-lg bg-white py-1.5 pr-3 pl-1.5 text-plum">
                    <BoxPhoto photos={boxPhotos(box)} width={64} className="h-12 w-12 rounded-md" />
                    <span className="whitespace-nowrap"><span className="block leading-tight font-bold">{box.name}</span>
                      <span className="text-[15px]">{formatPrice(box.price)}, keeps {boxShelfLife(box.items)} days</span></span>
                    <AddButton items={[{ boxId: box.id }]} describe={box.name} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
