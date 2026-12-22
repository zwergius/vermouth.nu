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

The review page and `submitReview` each fetch the order once from Medusa. One
inventory item on the ordered variant means a direct purchase. Multiple items mean
a package. For each item, follow its variants to the individual product that uses
only that stock. Never review the package itself. Missing or ambiguous matches get
a retry notice instead of a form; verified products stay available.

Forms prefer a direct purchase when a product also appears in a package. The action
rechecks the exact product and source line, then sends all verified lines for that
product to moderation. Inventory links are current, not a purchase-time snapshot.
Preserve the original variant when changing package contents.

If the order loads but the product and source line cannot be verified together,
the action returns 403 without writing a review. The review lookup returns 404 for
a missing order and 503 for a service outage. The parent order layout makes its
own request and can fail before the review page loads.

Run `pnpm test:unit --run 'src/routes/ordrer/[id]/anmeld'` for fixture coverage and
`pnpm test:integration tests/order-review.spec.ts` with a configured storefront and a
test order containing at least two distinct products. Playwright intercepts the review
submission so it does not create a real review.
