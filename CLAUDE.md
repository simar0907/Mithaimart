# MithaiMart

An online store for Indian sweets and namkeen, sold by weight. Built for LEAP AI Residency Evaluation 1. The full plan is in PLAN.md. Read it before starting a new step.

## Stack

Next.js (App Router), TypeScript, Tailwind, shadcn/ui, Supabase, Claude API, Vercel.

## How to work

- Do one step from PLAN.md at a time. Say what you will do before changing files.
- Run `npm run build` before every commit. Do not commit if it fails.
- Keep code simple enough for me to explain in a demo. After each step, tell me in plain words what the server does and which table changes.
- Ask me before adding a package that is not in the stack.

## Secrets

- Keys live only in `.env.local` and in Vercel settings. Never put a key in code, in a commit or in logs/.
- Only names starting with `NEXT_PUBLIC_` reach the browser. The Supabase service role key and the Claude API key must never start with that.

## Store rules

- Weights are stored in grams: 250, 500 or 1000.
- Price = price per kg x grams / 1000. The server recalculates it at checkout.
- Best before = order date + shelf life in days, using the Asia/Kolkata date. A box uses its shortest shelf life.
- Orders above 5 kg get 10% off. Exactly 5 kg does not.
- Gift wrap is Rs 49, with a message of up to 150 characters.
- Only admins can open admin pages or do admin actions. Users see only their own cart and orders. Check this on the server and in the database, not just on the page.

## Design

- The look comes from design/homepage-reference.html.
- Colours: pink #B4125A, yellow #FFC233, green #DDE9C4, plum #3B0B26 for text, white background.
- Fonts: Yatra One for headings, Mukta for everything else.
- Use real photos of the sweets. Each one is listed in lib/photos.json with its author and licence.
- Use sentence case and plain words. Buttons say what they do. No emoji.
- Every page must work at 390 px wide, by keyboard, and with buttons at least 44 px tall.
