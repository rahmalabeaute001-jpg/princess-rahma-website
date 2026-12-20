# Online shop and payments

## What customers see
Beauty shop -> **Add to cart** -> Cart (current prices and stock) -> Checkout (sign in; delivery or pick-up; payment) -> Order page (status, cancel while still "Received").
Delivery needs wilaya and street address; pick-up needs none. Cash on delivery is for deliveries, "pay at the salon" for pick-ups, card for both once switched on.

## What the database guarantees (tested)
- The browser only sends product ids and quantities. Prices, delivery fee and totals are calculated in the database, so they cannot be tampered with.
- Stock is reserved at the moment the order is placed. If two customers order the last item together, exactly one succeeds.
- A cancelled or refunded order puts its stock back exactly once and can never be re-opened.
- An unpaid card order is cancelled after two hours and its stock released (this needs the clean-up call below).
- Customers can only read and cancel their own orders; plain staff can read orders; managers change status and record cash received.

## Salon workspace (`/admin`)
- **Shop orders**: status (Received, Being prepared, On its way, Delivered, Cancelled, Refunded), "Mark payment received" for cash, WhatsApp link to the customer.
- **Shop settings** (owner): home delivery, pick-up, cash on delivery, card payment, delivery fee, free-delivery amount.

## Cash on delivery and pay at the salon
Work immediately after the database update. Nothing else to set up.

## Card payment with Chargily Pay (optional)
1. Create a Chargily Pay account and copy the **secret key** (use the test key first).
2. In Netlify -> Environment variables add (mark them as secrets):
   - `CHARGILY_SECRET_KEY` = the secret key
   - `CHARGILY_MODE` = `test` (change to `live` when ready)
   - `SUPABASE_SERVICE_ROLE_KEY` = Supabase -> Project Settings -> API -> service_role key. It is used only by the server to record a payment and is never sent to browsers.
3. Redeploy. In the workspace, Shop settings -> tick "Online card payment".
4. In Chargily's dashboard (Developers) add the webhook address `https://YOUR-SITE/api/webhooks/chargily`. The site also sends this address with every payment.
5. Place a test order paying by card with Chargily's test cards, and check it turns to "Being prepared" and "Paid".

How it works: the site asks Chargily for a payment page for the exact order total; when the customer pays, Chargily sends a signed notice to the webhook. The site checks the signature and the amount before marking the order paid. If either is wrong, nothing changes.

**Not tested against the real Chargily service** (only against a stand-in that follows its documentation). Test in Chargily's test mode before going live. If the card option does not appear at checkout, the provider keys are missing.

## Clean-up of abandoned card orders (not scheduled yet)
`expire_unpaid_card_orders()` exists in the database but nothing calls it on a schedule yet. Until a schedule is added, unpaid card orders keep their stock reserved; cancel them in the workspace if needed.
