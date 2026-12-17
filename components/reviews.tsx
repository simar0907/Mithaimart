import Link from "next/link";
import { saveReview } from "@/lib/actions/reviews";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionForm } from "./action-form";

type Review = { id: number; user_id: string; author_name: string; rating: number; comment: string; created_at: string };
type Summary = { summary: string; tags: string[]; review_count: number };

function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={`${rating} out of 5`} className="tracking-[2px] text-pink">
      {"★".repeat(rating)}<span className="text-[#c9b3bd]">{"★".repeat(5 - rating)}</span>
    </span>
  );
}

export async function Reviews({ productId, slug }: { productId: number; slug: string }) {
  const supabase = await createClient();
  const [profile, { data }, { data: summary }] = await Promise.all([
    getProfile(),
    supabase.from("reviews").select("id, user_id, author_name, rating, comment, created_at").eq("product_id", productId).order("id", { ascending: false }).returns<Review[]>(),
    supabase.from("review_summaries").select("summary, tags, review_count").eq("product_id", productId).maybeSingle<Summary>(),
  ]);
  const reviews = data ?? [];
  const average = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
  const mine = reviews.find((review) => review.user_id === profile?.id);

  return (
    <section className="mt-16 grid gap-x-[72px] gap-y-10 lg:grid-cols-[3fr_2fr]">
      <div>
        <h2 className="font-display text-[34px] leading-[1.15]">Reviews</h2>
        <p className="mt-2 mb-6 text-[19px]">
          {reviews.length === 0
            ? "No reviews yet. Be the first to write one."
            : <><strong>{average.toFixed(1)} out of 5</strong> from {reviews.length} {reviews.length === 1 ? "review" : "reviews"}</>}
        </p>
        {summary && reviews.length >= 3 && (
          <div className="mb-8 rounded-xl bg-yellow-tile px-6 py-5">
            <h3 className="text-[21px] font-bold">Customers say</h3>
            <p className="mt-1.5">{summary.summary}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {summary.tags.map((tag) => <li key={tag} className="rounded-md bg-white px-3 py-1 text-[15px] font-bold">{tag}</li>)}
            </ul>
            <p className="mt-3 text-[15px]">AI-generated from customer reviews</p>
          </div>
        )}
        <ul className="grid gap-5">
          {reviews.map((review) => (
            <li key={review.id} className="border-b border-[#e7d7df] pb-5">
              <p className="flex flex-wrap items-center gap-x-3"><Stars rating={review.rating} /> <strong>{review.author_name}</strong>
                <span className="text-[15px] text-plum-soft">
                  {new Date(review.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}
                </span>
              </p>
              <p className="mt-1 break-words whitespace-pre-line">{review.comment}</p>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="font-display text-[34px] leading-[1.15]">{mine ? "Change your review" : "Write a review"}</h2>
        {profile ? (
          <ActionForm key={mine?.id ?? "new"} action={saveReview} submitLabel={mine ? "Update review" : "Add review"} pendingLabel="Saving" className="mt-4 grid gap-4" buttonClass="btn-pink justify-self-start">
            <input type="hidden" name="product_id" value={productId} />
            <fieldset>
              <legend className="font-bold">Rating</legend>
              <div className="mt-1 flex flex-wrap gap-x-4">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <label key={rating} className="flex min-h-11 items-center gap-2">
                    <input type="radio" name="rating" value={rating} required defaultChecked={mine?.rating === rating} className="h-5 w-5 accent-pink" /> {rating}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="font-bold">Your review
              <textarea name="comment" required maxLength={1000} rows={4} defaultValue={mine?.comment} className="field h-auto py-2" />
            </label>
          </ActionForm>
        ) : (
          <p className="mt-3"><Link href={`/login?next=/products/${slug}`} className="link">Log in</Link> to rate this and write a review.</p>
        )}
      </div>
    </section>
  );
}
