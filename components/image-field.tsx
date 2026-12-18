"use client";

import { useState } from "react";
import { COLLAGE } from "@/lib/store-rules";
import { Photo } from "./photo";

type Props = { current: string; photos: { name: string; path: string }[] };

// Pick one of the store's photos, or paste a link to another one.
export function ImageField({ current, photos }: Props) {
  const isLink = current.startsWith("https://");
  const [photo, setPhoto] = useState(isLink || !current ? photos[0].path : current);
  const [link, setLink] = useState(isLink ? current : "");
  const shown = /^https:\/\/\S+\.\S+/.test(link) ? link : photo;
  return (
    <div className="grid items-end gap-4 sm:col-span-2 sm:grid-cols-[110px_1fr_1fr]">
      {shown === COLLAGE
        ? <span className="flex h-[110px] w-[110px] items-center justify-center rounded-lg bg-green-tile p-2 text-center text-[15px]">Made from the sweets below</span>
        : <Photo src={shown} width={240} className="h-[110px] w-[110px] rounded-lg" />}
      <label className="font-bold">Photo
        <select name="image" value={photo} onChange={(event) => setPhoto(event.target.value)} className="field">
          {photos.map(({ name, path }) => <option key={path} value={path}>{name}</option>)}
        </select>
      </label>
      <label className="font-bold">Or a photo link (optional)
        <input name="photo_link" type="url" value={link} onChange={(event) => setLink(event.target.value.trim())} placeholder="https://" className="field" />
      </label>
    </div>
  );
}
