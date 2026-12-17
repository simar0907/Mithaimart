import { formatPrice, formatWeight } from "@/lib/store-rules";

type Props = { grams: number; subtotal: number; discount: number; giftFee: number; total: number };

export function Totals({ grams, subtotal, discount, giftFee, total }: Props) {
  const rows = [
    [`Items, ${formatWeight(grams)}`, formatPrice(subtotal)],
    ...(discount > 0 ? [["10% off above 5 kg", `−${formatPrice(discount)}`]] : []),
    ...(giftFee > 0 ? [["Gift wrap", formatPrice(giftFee)]] : []),
  ];
  return (
    <dl aria-live="polite">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-1"><dt>{label}</dt><dd>{value}</dd></div>
      ))}
      <div className="mt-2 flex justify-between gap-4 border-t-2 border-plum pt-3 text-[22px] font-bold"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
    </dl>
  );
}
