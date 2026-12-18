import type { Metadata } from "next";
import photos from "@/lib/photos.json";

export const metadata: Metadata = { title: "Photo credits | MithaiMart" };

const LICENCES: Record<string, string> = {
  "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0/",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
};

export default function PhotoCreditsPage() {
  return (
    <div className="page max-w-[820px]">
      <h1 className="title">Photo credits</h1>
      <p className="mt-3 mb-7 text-[19px]">The sweet and namkeen photos come from Wikimedia Commons. We made them smaller and cropped them to fit. Thank you to everyone who shared them.</p>
      <ul>
        {photos.map(({ slug, name, title, author, licence }) => (
          <li key={slug} className="border-b border-[#e7d7df] py-3">
            <a href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(title.replaceAll(" ", "_"))}`} className="link">{name}</a>
            {" "}by {author}, {LICENCES[licence] ? <a href={LICENCES[licence]} className="underline">{licence}</a> : licence}
          </li>
        ))}
      </ul>
    </div>
  );
}
