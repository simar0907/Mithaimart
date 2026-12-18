"use client";

import Image from "next/image";
import { useState } from "react";

type Props = { src: string; alt?: string; width?: number; className?: string; first?: boolean };

// A photo of a sweet, cropped to fill the space given by className. If it cannot load, we say so.
export function Photo({ src, alt = "", width = 480, className = "", first = false }: Props) {
  const [failed, setFailed] = useState("");
  if (failed === src || !src) {
    return <span className={`flex items-center justify-center bg-green-tile p-1 text-center text-[13px] leading-tight ${className}`}>No photo</span>;
  }
  // Photos on this site are resized for the screen. Links to other sites are shown as they are.
  return (
    <Image src={src} alt={alt} width={width} height={width} unoptimized={!src.startsWith("/photos/")} loading={first ? "eager" : "lazy"}
      onError={() => setFailed(src)} className={`bg-green-tile object-cover ${className}`} />
  );
}

// A festival box: four photos of what is inside, or the box's own photo if it has one.
export function BoxPhoto({ photos, width = 160, className = "" }: { photos: string[]; width?: number; className?: string }) {
  if (photos.length === 1) return <Photo src={photos[0]} width={width * 2} className={`aspect-square ${className}`} />;
  return (
    <span className={`grid aspect-square grid-cols-2 gap-[4%] bg-pink p-[5%] ${className}`}>
      {photos.map((photo, i) => <Photo key={i} src={photo} width={width} className="aspect-square h-full w-full rounded-[3px]" />)}
    </span>
  );
}
