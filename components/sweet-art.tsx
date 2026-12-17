import Image from "next/image";

// The drawing for a product or box. The file path comes from the image column in the database.
export function SweetArt({ src, size, className = "" }: { src: string; size: number; className?: string }) {
  return <Image src={src} alt="" width={size} height={size} unoptimized className={className} />;
}
