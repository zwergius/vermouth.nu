# create-svelte

Everything you need to build a Svelte project, powered by [`create-svelte`](https://github.com/sveltejs/kit/tree/main/packages/create-svelte).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```bash
# create a new project in the current directory
npm create svelte@latest

# create a new project in my-app
npm create svelte@latest my-app
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```bash
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```bash
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://kit.svelte.dev/docs/adapters) for your target environment.

## Tasting dates (Understory)

The `/smagninger` page reads public, active events for the existing Vermouth tasting
experience from Understory. It lists sessions at Bunker526, using the local times returned
by Understory and Danish date formatting. On each server page load, Understory is queried for events starting from the
current Danish time. Only public, active events are shown. There is no browser timer or application cache. If Understory is
unavailable or returns no upcoming tastings, the page shows an empty-state message and hides the booking button.

Create an internal integration key with `event.read` access in Understory's
Company settings → Integrations. Configure these private environment variables:

```dotenv
UNDERSTORY_CLIENT_ID=
UNDERSTORY_CLIENT_SECRET=
```

Use `.env` locally and set both as secrets in the Cloudflare deployment environment.
Never prefix them with `PUBLIC_` or commit their values. The experience ID is configured in `src/routes/smagninger/+page.server.ts`.

## Order reviews

The existing `/ordrer/[id]/anmeld` link shows one form per distinct purchased product.
Submitting one review shows a confirmation and leaves other drafts and ratings intact.
Customers can reopen the same email link to review another product. A fresh visit
shows all eligible forms again; the page does not store progress or drafts in the browser.

The review page and `submitReview` read the ordered variant’s inventory from Medusa.
Multiple inventory items identify a package. Each item must match exactly one
non-package product whose variant uses only that item. Other packages can share
the stock. A missing or ambiguous match shows a retry notice and never authorizes
a review. Verified products stay available. A separate purchase takes precedence
as the form source. The action rechecks that exact product/line pair and retains
all verified lines for moderation.

If the expanded request fails, the reduced lookup still requests inventory IDs
without the reverse relations. A direct purchase needs a single inventory link or
a known individual storefront handle. Without either, even a retired standalone
product can look like a package with a missing variant. We omit that line, show a
retry notice and reject submissions against it without writing a review. Other
verified lines still work, even for the same product. Retrying cannot restore lost
historical data.

These are current links, not a purchase-time snapshot. Preserve the original variant
when changing package contents. Classify packages under `packs` and keep the route’s
`PACKAGE_HANDLES` exclusion list current when adding storefront products. Both guard
against treating a package with incomplete data as an individual product. Neither
category nor handle determines package contents.

The review lookup returns 404 for a confirmed missing order and 503 for a service
outage. The parent order layout makes its own request and can fail before the
review page loads.

Run `pnpm test:unit --run 'src/routes/ordrer/[id]/anmeld'` for fixture coverage and
`pnpm test:integration tests/order-review.spec.ts` with a configured storefront and a
test order containing at least two distinct products. Playwright intercepts the review
submission so it does not create a real review.
