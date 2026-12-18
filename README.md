# San Diego AI

Astro site plus a Cloudflare Worker and Durable Object for booking at
[sandiego-ai.com](https://sandiego-ai.com).

## Commands

```sh
npm install
npm test
npm run deploy
```

Deploy is manual, with no Git auto-build. `npm run deploy` builds the site
first, then deploys with the pinned Wrangler devDependency. Run it from the
repo root after pulling. The production custom domain, sandiego-ai.com, is
declared in `wrangler.jsonc` and matches Cloudflare.

## Booking payment policy

- Office visits: no card required. Pay after the session.
- Onsite and virtual visits: Square card on file required. Nothing is charged
  when booking. Mike charges manually after the session from the private admin
  link in the owner booking email.
- Booked side-by-side amounts: $50 for 60 minutes, $90 for 120 minutes.
- Free move or cancel until 4 hours before office or virtual visits, and until
  6 PM Pacific the day before onsite visits.
- Late-cancel or no-show fee where a card is on file: $25.
- Guarantee: admin can mark no charge instead of charging the session.
- Cards are saved for that booking only and disabled after final resolution.

Card numbers never touch this site's servers. The browser tokenizes the card
with Square's Web Payments SDK using `STORE` intent. The Worker stores only
Square customer/card IDs, brand, last four digits, consent time, policy
version, and payment state.

## Square setup

Square app: **San Diego AI Booking**

- Production application ID: `sq0idp-98G-BklNvN_rz3gAcmmCww`
- Sandbox application ID: `sandbox-sq0idb-2WVJO1iJpfAaShBfKjjtUA`
- Production location: **San Diego AI**, `LJZJ0RM479VNK`

Application and location IDs are public identifiers. The access token is a
secret. Never put it in git, chat, screenshots, or client-side code.

### Production secret

Mike sets the production token himself from the repo root:

```sh
npx wrangler secret put SQUARE_ACCESS_TOKEN
```

Paste the production access token for **San Diego AI Booking** when Wrangler
prompts. Do not send the token in chat.

Production is the default environment. No other Square variables are required
for production because the production application and location IDs are in
`src/config/booking.ts`.

Until `SQUARE_ACCESS_TOKEN` is set, onsite and virtual booking fails closed
with a call/text message and does not create a hold. Office booking still
works.

### Sandbox testing

Use a separate Worker environment or temporary dashboard variables. Do not
point production traffic at sandbox credentials.

```sh
npx wrangler secret put SQUARE_ACCESS_TOKEN
npx wrangler secret put SQUARE_LOCATION_ID
```

Set these Worker variables for the sandbox deployment:

```text
SQUARE_ENVIRONMENT=sandbox
SQUARE_APPLICATION_ID=sandbox-sq0idb-2WVJO1iJpfAaShBfKjjtUA
SQUARE_LOCATION_ID=<sandbox location ID from Square Developer Console>
```

For sandbox, `SQUARE_ACCESS_TOKEN` must be the sandbox access token for the
same app. The booking page reads `/api/payment-config`, so the SDK script,
application ID, and location ID follow the Worker environment.

Remove sandbox variables and restore the production token before production
deploy. Verify `/api/payment-config` shows `environment: "production"` and
`enabled: true` without exposing any token.

## Card-hold test checklist

1. Office booking: no card section, phone required, hold and confirmation work
   with no Square token configured.
2. Onsite or virtual with no Square token: card section explains call/text,
   submit stays blocked, and no hold is created.
3. Sandbox onsite booking: Square card form loads, consent is required,
   nothing is charged, confirmation and owner emails show card brand/last4,
   policy, and owner admin link.
4. Sandbox virtual booking: same card flow, Meet link still created on confirm.
5. Move before cutoff: allowed. Move after cutoff: blocked with call/text.
6. Cancel before cutoff: no fee, card disabled.
7. Cancel after cutoff: $25 fee charged once, customer and owner emails say so.
8. Admin charge booked amount after start: $50 or $90 charged once, repeat
   click does not double-charge, card disabled.
9. Admin adjusted charge: explicit amount and confirmation required.
10. Admin no-show fee: $25 charged once.
11. Admin no charge: no session charge, card disabled.
12. Failed card charge: booking/payment state shows failed, admin can retry,
    and late-cancel still cancels while flagging the failed fee to the owner.
13. Privacy page and booking copy match the policy above.
