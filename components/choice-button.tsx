type Props = { selected: boolean; onClick: () => void; onPink?: boolean; children: React.ReactNode };

// A button that stays pressed, used for weights and filters.
export function ChoiceButton({ selected, onClick, onPink = false, children }: Props) {
  const colours = onPink
    ? selected ? "border-white bg-white text-plum" : "border-pink-line bg-pink text-white"
    : selected ? "border-plum bg-plum text-white" : "border-plum bg-white text-plum";
  const size = onPink ? "min-h-[52px] px-4" : "min-h-11 px-4";
  return (
    <button type="button" aria-pressed={selected} onClick={onClick}
      className={`flex items-center gap-2 rounded-lg border-2 ${size} ${colours}`}>
      {children}
    </button>
  );
}
