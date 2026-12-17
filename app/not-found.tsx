import Link from "next/link";
import { StoreMessage } from "@/components/store-message";

export default function NotFound() {
  return (
    <StoreMessage title="We can’t find that page" text="It may have moved, or it may not be yours to see.">
      <Link href="/" className="btn mt-6 bg-yellow text-plum">Back to the store</Link>
    </StoreMessage>
  );
}
