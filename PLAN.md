# MithaiMart build plan

MithaiMart sells Indian sweets and namkeen by weight. Shoppers see the price for the weight they pick and the best-before date for every item. Admins manage products and festival boxes, and see orders.

**Submission closes Fri 18 Dec, 8:00 PM. Target: finished and pushed by 6:30 PM.**

## Stack

| Part | Choice | Why |
|---|---|---|
| Website and server | Next.js, TypeScript | Pages and server code live in one project |
| Styling | Tailwind, shadcn/ui | Fast to build, easy to keep consistent |
| Database and login | Supabase | Postgres, login and per-user access rules together |
| AI | Claude API, called only from the server | The key never reaches the browser |
| Hosting | Vercel | Public URL, deploys on every push |

## Design direction

- Rani pink, kesar yellow, pistachio green and a dark plum for text
- Yatra One for headings (based on hand-painted signs), Mukta for everything else
- Sweets sit on green tiles and namkeen on yellow, so type is visible at a glance
- Main idea: the mithai box on the homepage fills up as the weight changes

## Pages

| Page | Who can open it |
|---|---|
| Home, with search and filters | Everyone |
| Product page, with weights, shelf life and reviews | Everyone |
| Festival boxes and AI box builder | Everyone |
| Sign up, log in | Everyone |
| Cart, checkout, my orders, order detail | Logged-in users |
| Admin: products, boxes, orders | Admins only |

## Database tables

| Table | What it stores | Connects to |
|---|---|---|
| profiles | name, role (user or admin) | the Supabase login |
| products | name, type, region, shelf life in days, price per kg, image, stock in grams | |
| boxes | name, festival, price, image | |
| box_items | which product and how many grams are in a box | boxes, products |
| cart_items | user, product or box, grams, quantity | profiles, products, boxes |
| orders | user, address, totals, discount, gift wrap, gift message, status, date | profiles |
| order_items | name, grams, quantity and price at purchase, best-before date | orders, products, boxes |
| reviews | user, product, rating 1 to 5, text | profiles, products |
| review_summaries | AI summary, tags, number of reviews used | products |

## Rules the server enforces

1. Price = price per kg x grams / 1000. The server works it out again at checkout and never trusts the browser.
2. Best before = order date + shelf life, saved on each order item. For a box, use its shortest shelf life.
3. Placing an order checks stock, creates the order, reduces stock and empties the cart in one database function. If any part fails, nothing is saved.
4. An order above 5 kg gets 10% off automatically. Exactly 5 kg does not.
5. Gift wrap adds Rs 49. The message limit is 150 characters.
6. Users can read only their own cart and orders. This is enforced in the database, not only on the page.
7. New accounts always get the role "user". Users cannot change their own role.
8. The AI box builder suggests only products in the database. The server checks the products and adds up the total, so it cannot go over budget.

## Build order

| # | Step | Finished when | Target time (Fri) |
|---|---|---|---|
| 1 | Empty folder, CLAUDE.md, this plan, public GitHub repo | First commit pushed, no keys in it | 8:00 AM |
| 2 | Next.js app deployed to Vercel | Live URL opens in a private window | 8:30 AM |
| 3 | Tables, access rules, 30+ products, 4 boxes | Rows visible in Supabase | 9:30 AM |
| 4 | Sign up, log in, roles | A user typing /admin is turned away | 10:15 AM |
| 5 | Homepage, search, filters, product page | 500 g shows half the per-kg price | 11:30 AM |
| 6 | Cart saved per user | Cart is still there after logging in again | 12:15 PM |
| 7 | Checkout, fake payment, order history | Stock drops, best-before date shows | 1:30 PM |
| 8 | Admin: products, boxes, orders | A new product appears on the store | 2:30 PM |
| 9 | Bulk discount, gift wrap and message | Both show in order history | 3:00 PM |
| 10 | AI box builder | Box total stays within budget | 3:45 PM |
| 11 | Reviews and AI summary | Summary appears at 3 reviews | 4:30 PM |
| 12 | Use my location | City and pincode fill in | 4:50 PM |
| 13 | Run the tests on the live URL, fix problems | All tests marked in README | 5:45 PM |
| 14 | README, export logs, check for keys, final push | Everything is in the repo | 6:30 PM |

If time runs short, drop step 12 first, then step 11. Steps 1 to 8, 13 and 14 cannot be dropped.

## Tests for the README

Mark each one Pass or Fail after trying it on the live URL.

1. 500 g shows half the per-kg price
2. Best-before date equals order date plus shelf life
3. Stock drops after an order
4. A product added by the admin appears on the store
5. Checkout with an empty cart is blocked
6. Ordering more than the stock is blocked
7. A logged-out visitor opening the cart is sent to log in
8. A normal user typing the admin address is blocked
9. Changing the order id in the URL does not show another user's order
10. 5 kg gets no discount, 5.25 kg gets 10% off
