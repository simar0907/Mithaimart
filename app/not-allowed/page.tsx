import Link from "next/link";
import { StoreMessage } from "@/components/store-message";

export default function Page() {
  return (
    <StoreMessage title="This page is for admins" text="Your account does not have admin access.">
      <Link href="/" className="btn mt-6 bg-yellow text-plum">Back to the store</Link>
    </StoreMessage>
  );
}
