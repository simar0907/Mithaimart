// Shown when something cannot load, or is not for this visitor.
export function StoreMessage({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <section className="flex min-h-[70vh] flex-col justify-center bg-pink px-6 text-white">
      <div className="mx-auto w-full max-w-[1192px]">
        <h1 className="font-display text-[clamp(36px,5vw,60px)] leading-[1.1]">{title}</h1>
        <p className="mt-4 text-xl">{text}</p>
        {children}
      </div>
    </section>
  );
}
