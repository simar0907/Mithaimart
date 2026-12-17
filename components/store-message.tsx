// Shown while the store loads, or when it cannot load.
export function StoreMessage({ title, text }: { title: string; text: string }) {
  return (
    <main className="flex min-h-screen flex-col justify-center bg-pink px-6 text-white">
      <div className="mx-auto w-full max-w-[1192px]">
        <p className="font-display text-[32px] leading-none text-yellow">MithaiMart</p>
        <h1 className="mt-6 font-display text-[clamp(36px,5vw,60px)] leading-[1.1]">{title}</h1>
        <p className="mt-4 text-xl">{text}</p>
      </div>
    </main>
  );
}
