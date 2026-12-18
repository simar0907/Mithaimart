// Saves a copy of each product photo from Wikimedia Commons into public/photos.
// Runs before every build. If a photo cannot be fetched, the build stops and the old site stays live.
import fs from "node:fs";
import path from "node:path";

const photos = JSON.parse(fs.readFileSync("lib/photos.json", "utf8"));
const cache = ".next/cache/photos"; // Vercel keeps this folder between builds.
fs.mkdirSync("public/photos", { recursive: true });
fs.mkdirSync(cache, { recursive: true });

const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

async function download(title) {
  const url = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(title)}?width=960`;
  for (let attempt = 1; attempt <= 6; attempt++) {
    const reply = await fetch(url, { headers: { "User-Agent": "MithaiMart student project (https://github.com/simar0907/Mithaimart)" } });
    if (reply.ok && reply.headers.get("content-type")?.startsWith("image/")) return Buffer.from(await reply.arrayBuffer());
    console.log(`Status ${reply.status} for ${title}, trying again`);
    await wait(Math.min(30, Number(reply.headers.get("retry-after")) || attempt * 5));
  }
  throw new Error(`Could not get the photo ${title}`);
}

for (const { slug, title } of photos) {
  const target = path.join("public/photos", `${slug}.jpg`);
  if (fs.existsSync(target)) continue;
  // The title is part of the saved name, so changing a photo fetches the new one.
  const saved = path.join(cache, `${slug}-${Buffer.from(title).toString("hex").slice(-24)}.jpg`);
  if (!fs.existsSync(saved)) {
    fs.writeFileSync(saved, await download(title));
    await wait(0.7);
  }
  fs.copyFileSync(saved, target);
}
console.log(`${photos.length} photos ready`);
