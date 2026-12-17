import type { TypeFilter } from "./product-list";

type Props = {
  cartCount: number;
  search: string;
  onSearch: (text: string) => void;
  onPickType: (type: TypeFilter) => void;
};

const link = "flex min-h-11 items-center hover:text-yellow";

export function Header({ cartCount, search, onSearch, onPickType }: Props) {
  return (
    <header className="bg-pink text-white">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-7 gap-y-3 px-6 py-4">
        <p className="font-display text-[32px] leading-none text-yellow">MithaiMart</p>
        <nav aria-label="Main" className="order-last flex w-full flex-wrap gap-x-5 lg:order-none lg:w-auto">
          <a href="#counter" className={link} onClick={() => onPickType("sweet")}>Sweets</a>
          <a href="#counter" className={link} onClick={() => onPickType("namkeen")}>Namkeen</a>
          <a href="#boxes" className={link}>Festival boxes</a>
          <a href="#builder" className={link}>Build a box</a>
        </nav>
        <input type="search" aria-label="Search sweets and namkeen" placeholder="Search kaju katli, chakli…"
          value={search} onChange={(event) => onSearch(event.target.value)}
          className="order-last h-12 w-full min-w-0 rounded-lg bg-white px-4 text-plum placeholder:text-plum-soft lg:order-none lg:w-auto lg:flex-1" />
        <p aria-live="polite" className="ml-auto rounded-lg bg-yellow px-4 py-2 font-bold text-plum lg:ml-0">
          Cart ({cartCount})
        </p>
      </div>
    </header>
  );
}
