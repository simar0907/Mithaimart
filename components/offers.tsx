const OFFERS = [
  ["Ordering more than 5 kg?", "10% comes off the bill on its own. There is no code to enter."],
  ["Sending it as a gift?", "Add gift wrap for ₹49 at checkout, with your own message of up to 150 characters."],
];

export function Offers() {
  return (
    <section className="mx-auto grid max-w-[1240px] gap-x-[72px] gap-y-9 px-6 py-[clamp(48px,6vw,80px)] md:grid-cols-2">
      {OFFERS.map(([title, text]) => (
        <div key={title}>
          <h2 className="mb-2 font-display text-[34px] leading-[1.15]">{title}</h2>
          <p className="max-w-[30em] text-[19px]">{text}</p>
        </div>
      ))}
    </section>
  );
}
