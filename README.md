# Shubh Jewellers

An online gold-jewellery store where **prices follow the daily gold rate**. The owner enters today's 24K / 22K / 20K / 18K rate once, and every product price updates. Customers browse, sign up, pay with Razorpay and track orders; the owner manages everything from an admin panel.

**Live demo:** https://YOUR-LIVE-URL  (payments run in Razorpay *test mode*, no real money moves)

| Home | Shop with filters | Product and price breakup |
|---|---|---|
| ![Home](docs/screenshots/home.png) | ![Shop](docs/screenshots/shop.png) | ![Product](docs/screenshots/product.png) |

| Cart and checkout | Admin: gold rate | Admin: orders |
|---|---|---|
| ![Checkout](docs/screenshots/checkout.png) | ![Gold rate](docs/screenshots/admin-gold-rate.png) | ![Orders](docs/screenshots/admin-orders.png) |

## Highlights

- **Transparent pricing.** Gold value (weight x today's rate) + making charges + 3% GST, itemised on every product. Example: 22K, 20 g, 10% making at Rs 13,100/g = **Rs 2,96,846**.
- **Store features.** Men / Women sections with admin-defined jewellery types, filters (type, purity, price), sorting, search, wishlist, cart, address checkout, order history.
- **Admin panel.** Daily gold rate, products with multi-photo upload and a live price preview, categories, order status.
- **Installable.** Works as a PWA: add it to your phone's home screen.
- **Secure by design.**
  - Prices are recalculated on the server; the browser only sends which pieces are in the cart.
  - Payments are confirmed by verifying Razorpay's HMAC signature, plus a webhook as a safety net.
  - Database row-level security: customers can only read their own orders, and only admins can write. The orders rules and the payment-signature checks were tested with scripts.
  - Past orders keep a price snapshot, so a later gold-rate change never alters them.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, row-level security) · Razorpay · deployed on Vercel.

## How the pricing works

```
gold value = weight x rate(karat)
making     = gold value x making %
GST        = (gold value + making) x 3%
total      = gold value + making + GST
```

Prices are never stored. They are computed from the latest row in `gold_rates`, so a new rate reprices the whole catalogue instantly. The formula lives in `lib/pricing.ts` and is mirrored by a SQL view; `npm run test:pricing` checks it.

## Run it locally

```bash
npm install
npm run dev          # http://localhost:3000, runs on built-in sample data
npm run test:pricing # checks the price formula
```

## Connect Supabase (optional, when you are ready)

1. Create a project at supabase.com.
2. SQL Editor: run `supabase/schema.sql`, `supabase/orders.sql`, `supabase/seed.sql`, then `supabase/enhancements.sql` (banners, collections, home sections, stores, rate history; safe to run again).
   Optional: `supabase/demo_gold_history.sql` fills a year of made-up gold rates so the rate chart has data.
3. Copy `.env.example` to `.env.local` and add the project URL and anon key.
4. Authentication: create your user, then run `insert into admins (user_id) values ('<uuid>')`.

## Admin panel (`/admin`)

Needs Supabase connected (see above).

1. Supabase -> Authentication -> Users -> **Add user** (email + password, tick "Auto confirm").
2. SQL editor: `insert into admins (user_id) select id from auth.users where email = 'YOUR_EMAIL';`
3. Open http://localhost:3000/admin and sign in.

| Screen | What you do |
|---|---|
| Gold rate | Enter today's 24K/22K/20K/18K rate per gram. Every price on the site updates. |
| Products | Add, edit, hide, mark out of stock, delete. Upload several photos, pick the main one. Live price preview. |
| Categories | Add sections (Men, Women, Kids...) and jewellery types under each, with a photo for every type (shown under "Shop by category"). |
| Banners | Upload laptop + phone images for the rotating home banner and choose where a tap goes: a collection, a jewellery type (e.g. all earrings), a section, the exchange / gold-rate page, or any link. |
| Collections | Hand-pick products into a themed collection with its own page. |
| Home sections | Add, rename and reorder sections below the categories (Trending Now, Shubh Swarn, Shubh Collections, New Arrivals...). |
| Exchange stores | Cities shown on the gold exchange page (Jalgaon, Burhanpur, Khandwa, Nashik to start). Exchange numbers live in `lib/site-config.ts`. |

Security: only users in the `admins` table can write. This is enforced by the database (row-level security),
not just the screens. Saving calls `/api/revalidate` so the storefront shows changes immediately.

## Speed

- Home, shop, collection and product pages are pre-built and cached for 5 minutes; saving in admin refreshes them at once.
- The shop filters and sorts in the browser, so taps respond instantly.
- Uploaded photos are shrunk to WebP before upload.
- `vercel.json` runs the site in Mumbai (`bom1`). Create your Supabase project in the same region (Mumbai) or change this line.

## Customers, cart and checkout

1. Run `supabase/orders.sql` in the SQL editor (after `schema.sql`).
2. Add to `.env.local` (server-only, no `NEXT_PUBLIC_`): `SUPABASE_SECRET_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`.
   Use Razorpay **test** keys (`rzp_test_...`) first.
3. Restart `npm run dev`.

Flow: customer signs up at `/login`, adds pieces to the cart, enters an address at `/checkout`, pays with Razorpay.
The server re-prices the cart from the database, creates the order, and confirms payment by verifying Razorpay's
signature. Orders appear under `/orders` for the customer and `/admin/orders` for you (set shipped/delivered there).

Test payment: use Razorpay test mode with their test UPI/card details from the Razorpay docs.
Each piece is unique, so the cart holds one of each.

### Webhook (recommended before going live)

If a customer pays and then closes the tab, only Razorpay knows the payment succeeded. The webhook tells your site.

1. Deploy the site (the webhook needs a public https URL; Razorpay cannot reach `localhost`).
2. Razorpay dashboard > Settings > Webhooks > Add new webhook:
   URL `https://YOURSITE/api/razorpay/webhook`, a secret you invent, events `payment.captured` and `order.paid`.
3. Put the same secret in `RAZORPAY_WEBHOOK_SECRET` on your host and redeploy.

To try it on your own computer, run a tunnel (for example `npx ngrok http 3000`) and use the https URL it prints.

When an order is paid the sold piece is hidden automatically. Cancelling a paid order in Admin offers to restock it.

## Price formula (`lib/pricing.ts`)

```
gold value = weight × rate(karat)
making     = gold value × making%
GST        = (gold value + making) × 3%
total      = gold value + making + GST
```
22K, 20 g, 10% making, ₹13,100/g gives ₹2,96,846.

## Structure

```
app/            pages: / , /shop , /product/[slug] , /admin/*
components/     Header, GoldRateBar, ProductCard, Gallery, PriceBreakup, filters, admin/*
lib/            pricing.ts, data.ts (Supabase or sample), sample-data.ts, types.ts
supabase/       schema.sql, seed.sql
```


## Add to home screen (PWA)

- **Android (Chrome):** menu (three dots) > *Install app* or *Add to Home screen*.
- **iPhone (Safari):** Share button > *Add to Home Screen*.

## Roadmap

Order confirmation emails, shipping integration, GST invoice PDFs.
