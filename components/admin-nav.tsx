import Link from "next/link";

export function AdminNav({ title }: { title: string }) {
  return (
    <div className="mb-7">
      <nav aria-label="Admin" className="mb-4 flex flex-wrap gap-x-6">
        <Link href="/admin" className="link flex min-h-11 items-center">Products and boxes</Link>
        <Link href="/admin/orders" className="link flex min-h-11 items-center">Orders</Link>
      </nav>
      <h1 className="title">{title}</h1>
    </div>
  );
}
