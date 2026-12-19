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
Customers can submit a subset and return through the same link. The browser remembers
successful submissions locally, not drafts or customer details. This is a display hint,
not a cross-device record or a substitute for server validation.

For packages, keep `packageContents` in `src/lib/data/products.ts` in sync with the
individual Medusa product handles. The form and `submitReview` expand the same list;
the action checks the product and source line against the order before sending the
review for moderation. When a bottle was also bought separately, the form uses that
standalone line and the review retains all verified source lines. If a package member
cannot be resolved, the page asks the customer to try again later. Verified products
remain reviewable; the package itself never becomes a fallback.

Run `pnpm test:unit --run 'src/routes/ordrer/[id]/anmeld'` for fixture coverage and
`pnpm test:integration tests/order-review.spec.ts` with a configured storefront and a
test order containing at least two distinct products. Playwright intercepts the review
submission so it does not create a real review.
