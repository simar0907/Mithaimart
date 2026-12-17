"use client";

import { useState } from "react";
import { SweetArt } from "./sweet-art";

type Props = { current: string; drawings: { name: string; path: string }[] };

// Pick one of the store's drawings, or paste a link to a photo.
export function ImageField({ current, drawings }: Props) {
  const isLink = current.startsWith("https://");
  const [drawing, setDrawing] = useState(isLink ? drawings[0].path : current || drawings[0].path);
  const [link, setLink] = useState(isLink ? current : "");
  return (
    <div className="grid items-end gap-4 sm:col-span-2 sm:grid-cols-[110px_1fr_1fr]">
      <SweetArt src={/^https:\/\/\S+\.\S+/.test(link) ? link : drawing} size={110} className="h-[110px] w-[110px] rounded-lg bg-green-tile object-contain p-2" />
      <label className="font-bold">Drawing
        <select name="image" value={drawing} onChange={(event) => setDrawing(event.target.value)} className="field">
          {drawings.map(({ name, path }) => <option key={path} value={path}>{name}</option>)}
        </select>
      </label>
      <label className="font-bold">Or a photo link (optional)
        <input name="photo_link" type="url" value={link} onChange={(event) => setLink(event.target.value.trim())} placeholder="https://" className="field" />
      </label>
    </div>
  );
}
