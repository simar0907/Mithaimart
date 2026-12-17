import Link from "next/link";
import { logOut } from "@/lib/actions/auth";
import { getProfile } from "@/lib/auth";
import { getCartCount } from "@/lib/cart";

const link = "flex min-h-11 items-center hover:text-yellow";

export async function Header() {
  const [profile, cartCount] = await Promise.all([getProfile(), getCartCount()]);
  return (
    <header className="bg-pink text-white">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-7 gap-y-2 px-6 py-4">
        <Link href="/" className="flex min-h-11 items-center font-display text-[32px] leading-none text-yellow">MithaiMart</Link>
        <nav aria-label="Main" className="order-last flex w-full flex-wrap gap-x-5 lg:order-none lg:w-auto">
          <Link href="/?type=sweet#counter" className={link}>Sweets</Link>
          <Link href="/?type=namkeen#counter" className={link}>Namkeen</Link>
          <Link href="/#boxes" className={link}>Festival boxes</Link>
          <Link href="/#builder" className={link}>Build a box</Link>
        </nav>
        <nav aria-label="Account" className="ml-auto flex flex-wrap items-center justify-end gap-x-5">
          {profile?.role === "admin" && <Link href="/admin" className={link}>Admin</Link>}
          {profile ? (
            <>
              <Link href="/orders" className={link}>My orders</Link>
              <form action={logOut}><button type="submit" className={link}>Log out</button></form>
            </>
          ) : (
            <Link href="/login" className={link}>Log in</Link>
          )}
          <Link href="/cart" className="btn bg-yellow text-plum">Cart ({cartCount})</Link>
        </nav>
      </div>
    </header>
  );
}
