# MithaiMart

An online store for Indian sweets and namkeen, sold by weight. Every product shows how long it keeps, and every order shows a best-before date. Built for LEAP AI Residency Evaluation 1.

**Live URL:** https://mithaimart.vercel.app

## Tech stack

| Part | What we use |
|---|---|
| Website and server | Next.js, TypeScript |
| Styling | Tailwind |
| 3D shop | three |
| Database and login | Supabase (Postgres) |
| AI | Claude API code is in place, called only from the server. It is switched off for now because the account has no credit |
| City and pincode lookup | OpenStreetMap |
| Hosting | Vercel |

## Database

| Table | What it stores |
|---|---|
| profiles | Name and role (user or admin) for each account |
| products | Sweets and namkeen, price per kg, shelf life, stock |
| boxes, box_items | Festival boxes, and the fixed mix inside each one |
| cart_items | Each user's cart |
| orders, order_items | Placed orders, with price and best-before date at the time |
| reviews, review_summaries | Ratings and reviews, and the AI "Customers say" summary |

Access rules in the database let people read only their own cart and orders, and let only admins change products and boxes. The SQL is in `supabase/`.

## Beyond the minimum

- Roles and private pages
- Use my location, for city and pincode
- Festive box builder. It sizes a box for the festival, group and budget, and adds the whole box to the cart. It uses a set formula while AI is switched off
- 10% off orders above 5 kg
- Gift wrap and message
- Reviews and star ratings. The AI summary is built but switched off
- A 3D shop on the homepage. The doors open, and the North, West, East and South counters show the sweets and namkeen to pick from. Devices without 3D get a simpler homepage
- Real photos of every sweet from Wikimedia Commons, with a credits page
- Stock limits while adding to the cart. They count every pack size and the sweets inside boxes
- A demo payment that can fail, to show that nothing is ordered

## Test list

The "Local copy" column was checked on 18 December in an automated browser, on a copy of the store with the same database rules. The AI and location services were replaced by stand-ins. The "Live" column was checked on the live site or its database on the same day. The owner checked tests 5, 8, 9 and 10 by hand.

| # | Check | Local copy | Live URL |
|---|---|---|---|
| 1 | 500 g shows half the per-kg price | Pass | Pass |
| 2 | Each order item shows order date + shelf life as its best-before date | Pass | Pass |
| 3 | Stock drops after an order | Pass | Pass |
| 4 | A product added by the admin appears on the store | Pass | Pass |
| 5 | Checkout with an empty cart is blocked | Pass | Pass |
| 6 | Adding or ordering more than the stock is blocked | Pass | Pass |
| 7 | A logged-out visitor opening the cart is sent to log in | Pass | Pass |
| 8 | A shopper typing the admin address is blocked | Pass | Pass |
| 9 | Changing the order id in the URL does not show another user's order | Pass | Pass |
| 10 | 5 kg gets no discount, 5.25 kg gets 10% off | Pass | Pass |

## Run it on your computer

1. Run `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the values.
3. In a new Supabase project, run `supabase/supabase-setup.sql`, `supabase/02-reviews-and-boxes.sql`, `supabase/03-stock-checks.sql` and `supabase/04-real-photos.sql`, in that order.
4. Run `npm run dev` and open http://localhost:3000.

To make an account an admin, run this in the Supabase SQL editor:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'YOUR EMAIL');
```

## How it was built

The store was built with Claude in a claude.ai chat. `logs/claude-chat-record.md` lists the prompts and what came out of them.
