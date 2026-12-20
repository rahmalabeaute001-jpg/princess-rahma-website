# Princess Rahma — beauty salon website and app

Next.js 16 (React 19, TypeScript) · Supabase (database, sign-in, image storage) · installable PWA · deploys to Netlify.

## Two parts
1. **The website** — this project, deployed on Netlify (`docs/DEPLOY-NETLIFY.md`).
2. **The database** — `princess-rahma-database-setup.sql`, pasted into the Supabase SQL Editor (`docs/DATABASE.md`).

The site reads everything it shows from that database: services, products, stock, promotions, team and the salon's contact details. Change them in the salon workspace (`/admin`) and the public pages update straight away.

## Languages
English (the plain addresses, e.g. `/services`), Arabic with right-to-left layout (`/ar/...`) and French (`/fr/...`). A visitor's phone language is used the first time; the language button in the header changes it and remembers the choice. Services, products, categories, promotions, team titles and the salon's address, hours and tagline can each be written in all three languages in the salon workspace; anything not translated falls back to English. The staff workspace itself (`/admin`) is English only.

## Online shop (cart, checkout, orders)
Customers add products to a cart, check out with delivery or pick-up, and pay cash on delivery, at the salon, or (once you add the provider keys) by card through Chargily Pay (EDAHABIA / CIB). Prices and stock are always taken from the database; stock is reserved the moment an order is placed. The salon team handles orders in `/admin`; the owner sets delivery fee and payment options there. Details: `docs/SHOP-AND-PAYMENTS.md`.

## What customers can do
Browse services and the beauty shop · order products (cart, checkout, order tracking) · request appointments (sign in, phone number required so the salon can confirm) · follow their requests · send messages from the Contact page · install the site as an app on a phone.

## What the salon team can do (`/admin`, after signing in with a team account)
Staff: see assigned appointments · Managers: all appointments and statuses, customer messages, services and products with photo upload · Owner: also the salon details (phone, WhatsApp, hours, address, social links).

## Run it locally
```
npm install
cp .env.example .env.local     # then fill in your own values
npm run dev                    # http://localhost:3000
npm run typecheck && npm run lint && npm run build
```
Without the two Supabase variables the site still works and shows clearly labelled sample content.

## Documentation
- `docs/DEPLOY-NETLIFY.md` — step-by-step Netlify and Supabase settings
- `docs/SHOP-AND-PAYMENTS.md` — how ordering works, card payment setup, testing in Chargily's test mode
- `docs/DATABASE.md` — database setup, team roles, everyday SQL snippets
- `docs/TEST-REPORT.md` — what was tested, bugs found and fixed, what is NOT tested
- `DEVELOPMENT_STATUS.md` — what is done and what is still open
