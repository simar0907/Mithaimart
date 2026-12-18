type Props = { quantity: number; min: number; max?: number; disabled?: boolean; onChange: (quantity: number) => void; name: string };

const step = "flex h-11 w-11 items-center justify-center text-xl font-bold disabled:opacity-40";

export function QuantityPicker({ quantity, min, max = 50, disabled, onChange, name }: Props) {
  return (
    <div role="group" aria-label={`Quantity of ${name}`} className="flex items-center rounded-lg border-2 border-plum bg-white">
      <button type="button" aria-label="One less" disabled={disabled || quantity <= min} onClick={() => onChange(quantity - 1)} className={step}>−</button>
      <span aria-live="polite" className="min-w-8 text-center font-bold">{quantity}</span>
      <button type="button" aria-label="One more" disabled={disabled || quantity >= max} onClick={() => onChange(quantity + 1)} className={step}>+</button>
    </div>
  );
}
