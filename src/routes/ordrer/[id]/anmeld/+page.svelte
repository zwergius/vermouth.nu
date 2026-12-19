<script lang="ts">
  import type { PageProps } from './$types'
  import { thumbnailSrcSet } from '$lib/helpers/images'
  import ProductReviewForm from './product-review-form.svelte'

  const { data, form }: PageProps = $props()
  const address = $derived(data.order.shipping_address ?? data.order.billing_address)
  const reviewerName = $derived([address?.first_name, address?.last_name].filter(Boolean).join(' '))
</script>

<svelte:head>
  <title>Anmeld ordre #{data.order.display_id} | Vermouth.nu</title>
</svelte:head>

<section class="content border-b border-black">
  <p class="text-xs font-bold uppercase">Ordre #{data.order.display_id}</p>
  <h1>Anmeld dine produkter</h1>
  <p>
    Fortæl os, hvad du synes om de flasker du har smagt. Anmeldelser bliver synlige, når de er
    godkendt.
  </p>
</section>

<section class="border-b border-black px-4 py-8 lg:px-20 lg:py-16">
  <div class="mx-auto max-w-5xl">
    {#if data.missingPackageProducts}
      <p role="status">Vi kunne ikke hente alle produkter i din pakke. Prøv igen senere.</p>
    {/if}
    {#each data.reviewableItems as item (`${data.order.id}:${item.productId}`)}
      <article class="border-b border-black py-8 first:pt-0 last:border-b-0">
        <div class="grid gap-8 lg:grid-cols-[14rem_1fr] lg:gap-12">
          <div class="flex flex-col items-center">
            {#if item.image}
              <img
                alt={item.title}
                class="aspect-square w-full max-w-48 object-cover"
                height="192"
                loading="lazy"
                sizes="(max-width: 1024px) 12rem, 12rem"
                src="{item.image}/w=192,h=192,fit=cover"
                srcset={thumbnailSrcSet(item.image)}
                width="192"
              />
            {/if}
          </div>

          <div>
            <h2
              id="review-heading-{item.productId}"
              class="mb-2 text-center text-lg font-bold text-brand-blue lg:mb-0 lg:text-left"
            >
              {item.title}
            </h2>
            <ProductReviewForm
              {item}
              {reviewerName}
              form={form?.productId === item.productId ? form : null}
            />
          </div>
        </div>
      </article>
    {/each}
    {#if !data.reviewableItems.length && !data.missingPackageProducts}
      <div class="mx-auto max-w-xl text-center">
        <h2 class="mb-4 text-base font-bold">Ingen produkter at anmelde</h2>
        <p class="text-sm">Vi kunne ikke finde produkter på ordren, der kan anmeldes.</p>
      </div>
    {/if}
  </div>
</section>
