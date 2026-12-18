import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-plum text-white">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-10 gap-y-4 px-6 py-10">
        <p className="font-display text-[28px] text-yellow">MithaiMart</p>
        <p className="text-[#f3cfdf]">
          A student project. No real payments are taken. <Link href="/photo-credits" className="underline underline-offset-4">Photo credits</Link>
        </p>
      </div>
    </footer>
  );
}
