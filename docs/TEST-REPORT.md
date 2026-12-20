# Test report

Everything below was run locally in a staging-style setup: **real PostgreSQL 16 (UTF-8)** loaded with the delivered SQL file, the **real PostgREST** API layer that Supabase uses, and stand-ins for Supabase sign-in and image storage. The website ran as the production build and was driven by a real Chromium browser.

**None of it was run against your real Supabase or Netlify projects.**

| Area | Result |
|---|---|
| Database setup (fresh install, update file twice, old schema + update, translations) | 10 of 10 pass |
| Database permissions as visitor, customer, staff, manager, owner (20 scenarios) | 20 of 20 pass |
| Public pages reading the live database | 13 of 13 pass |
| Arabic, French and right-to-left: addresses, language detection, translated database content, fallbacks, search-engine links, private pages | 10 of 10 pass |
| Layout: desktop, phone tab bar, no sideways scrolling | 3 of 3 pass |
| Right-to-left mirroring, language switcher, automatic language | 4 of 4 pass |
| Contact form and spam trap | 2 of 2 pass |
| Account: sign up, sign in, book, phone saved, sign out, password reset request | 11 of 11 pass |
| Booking and account in Arabic and French (language saved on her profile) | 7 of 7 pass |
| Salon workspace as manager (appointments, language shown, messages, Arabic-named services, translations, uploads, products) | 12 of 12 pass |
| Salon workspace as owner (salon details, also in Arabic and French) | 4 of 4 pass |
| Installable app, no pages cached, accessibility (all languages), JS errors, offline page | 7 of 7 pass |
| Site with no database connected, in all three languages | 14 content checks + 18 pages, all pass |
| Type check, lint, production build, `npm audit` | clean / 0 problems / passes / 0 vulnerabilities |

## Defects found and fixed in this round
1. The update SQL could not be run a second time (it rebuilt the team-list view with fewer columns). Now safe to re-run.
2. The Arabic Contact page scrolled sideways: the hidden spam-trap field sat far off the left edge, which creates scrolling in right-to-left pages.
3. The language switcher could bounce you back to your old language because the browser cached the redirect of the plain English address. It now uses fresh page loads.
4. The language button's accessible name did not contain its visible text; the header text wrapped to two lines on phones in Arabic and French.
5. Raw English database and sign-in errors could appear on Arabic and French pages; they are now translated.

## Defects found earlier (original project and first round)
Build failure from a typo; database setup that always failed (starter services lacked their web addresses); staff could never see their appointments; outdated Supabase libraries; no mobile menu, sign-out or password reset; booking collected no phone number; Arabic-named services got an empty web address; AVIF uploads allowed but rejected by storage; fake sample services shown when the database was empty; contact page had no form; placeholder text in the footer; admin and account pages crashed when no database was connected.

## Not tested / limits
- Real Supabase sign-in, email confirmation and reset links (only requests were tested), real storage, real Netlify builds.
- Google fonts (Cormorant Garamond, DM Sans, Amiri, Tajawal) could not load in the test environment, so typography was checked with fallback fonts only.
- The Arabic and French wording was written by an AI assistant and has not been reviewed by native speakers.
- Physical phones; screen readers beyond automated checks.
- Not built: online payment and checkout, order management screens, double-booking prevention, notifications.

## Online shop (added after the tables above)
| Area | Result |
|---|---|
| Ordering rules in the database (prices, stock, delivery fee, 16 kinds of refused order, cancel, closed orders, card payment results, abandoned-order expiry, simultaneous orders for the last item) | 14 of 14 pass |
| Shop in a real browser: cart, stock warnings, sign-in, cash on delivery, pick-up in Arabic, cancel, salon screen, owner shop settings, card payment with a stand-in provider (including forged and wrong-amount notices), safety and accessibility | 31 of 31 pass |
| Whole-site regression after the shop changes (the 103 checks above, updated for the new public shop setting) | 103 of 103 pass |
| Site with no database connected, including cart and checkout | 17 checks + 23 pages pass |

Defects found while building the shop: the payment retry did not reset a failed payment; the product cards and header overflowed on small phones; the checkout could cut off saving her phone number; cart and checkout crashed when no database was connected. All fixed.

Not tested: the real Chargily service (only a stand-in), order e-mails (none exist), real Supabase and Netlify.
