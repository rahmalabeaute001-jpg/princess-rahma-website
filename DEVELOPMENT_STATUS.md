# Princess Rahma — development status

## Done
- Redesigned public site (arch-and-lattice identity in rose, plum, pearl and gold), phone-first with an app-style tab bar.
- Home, services, shop, booking, contact, sign-in (with password reset and email links), my appointments, salon workspace.
- Public pages read the database: services, products and stock, promotions, team, salon details. Sample content only when no database is connected.
- Salon workspace: appointments, customer messages, services and products with photo upload, owner-only salon details; saves refresh the public pages immediately.
- Installable PWA: manifest with icons and shortcuts, offline page, update prompt, install button; the service worker never stores private pages.
- Netlify configuration, security headers, sitemap and robots, database update and complete setup file.
- Arabic (right-to-left) and French versions of the whole public site, with automatic language detection, a language switcher, translated database content and translated sign-in messages.
- Online shop: cart, checkout (delivery or pick-up), order tracking and cancellation, salon order screen, owner shop settings, cash/pay-at-salon, and card payment through Chargily Pay (needs your keys).
- Staging-style test suite passing (see docs/TEST-REPORT.md).

## Still open
- Connect and test against the real Supabase project and Netlify site (docs/DEPLOY-NETLIFY.md).
- Review the starter services' placeholder prices before launch.
- NOT STARTED: double-booking prevention for appointments and appointment reminders.
- Online card payment must be tested with Chargily's test keys; a schedule for cancelling abandoned card orders is still to be added.
- Order e-mails or messages to customers (none are sent yet).
- A native Arabic speaker and a native French speaker should review the wording. Supabase's emails are in English until the templates are edited.
- Legal pages (privacy policy, terms) once the salon's details are final.
