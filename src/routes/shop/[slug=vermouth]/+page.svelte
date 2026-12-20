<script lang="ts">
  import { fade } from 'svelte/transition'
  import { reduced_motion } from '$lib/actions/reduced-motion'
  import truckIcon from '$lib/assets/truck.svg'
  import type { ActionResult } from '@sveltejs/kit'
  import type { PageProps } from './$types'
  import { vermouths, type Handle } from '$lib/data/products'
  import {
    trackAddToCart,
    trackRemoveFromCart,
    GA_CATEGORY_LABEL_BY_HANDLE,
    GA_MISSING,
    trackViewItem,
    type GaListItem,
  } from '$lib/helpers/analytics'
  import {
    getDefaultVariant,
    getEligibleVariants,
    getVariantBySku,
    getVariantImage,
    getVariantImageAltText,
    getVariantGridItems,
    getVariantLabel,
    getVariantPriceDisplay,
    getVariantPresentation,
    type EligibleProductVariant,
  } from '$lib/helpers/product-variants'
  import { squareSrcSet } from '$lib/helpers/images'
  import { formatPrice } from '$lib/helpers/numbers'
  import { Form, QuantitySelector, RadioGroup } from '$lib/components/form-controls'
  import Marquee from '$lib/components/marquee.svelte'
  import AwardIcon, { awardResult } from '$lib/components/award-icon.svelte'
  import AwardSpotlight from './award-spotlight.svelte'
  import { reviewLabels } from '$lib/components/product-grid/product-awards.svelte'
  import ProductGridItem from '$lib/components/product-grid/product-grid-item.svelte'
  import ProductSliders from '$lib/components/product-sliders.svelte'
  import Seo from '$lib/components/SEO.svelte'
  import { afterNavigate, goto } from '$app/navigation'
  import { resolve } from '$app/paths'
  import { page } from '$app/state'

  const { slug } = $derived(page.params)
  const { data }: PageProps = $props()

  const REVIEWS_PAGE_SIZE = 2
  const FREE_SHIPPING_MINIMUM_DKK = 549

  const red = $derived(getVariantGridItems(data.categories.red))
  const white = $derived(getVariantGridItems(data.categories.white))
  const other = $derived(getVariantGridItems(data.categories.other))
  const packs = $derived(getVariantGridItems(data.categories.packs))
  const { cart, locale, product, purchasesPaused, region } = $derived(data)
  const {
    alcoholPercentage,
    awards: editorialAwards,
    extraImages,
    image,
    origin,
    recommendation,
    scores,
    taste,
    variantImages,
  } = $derived(vermouths[product.handle as Handle])
  // Keep the grid's editorial picks intact while showing standalone scores last.
  const awards = $derived(
    editorialAwards?.toSorted(
      (left, right) => Number(left.kind === 'score') - Number(right.kind === 'score'),
    ),
  )
  const productDescription = $derived(product.description ?? '')
  const eligibleVariants = $derived(getEligibleVariants(product))
  const defaultVariant = $derived(getDefaultVariant(product))
  const variant = $derived(
    getVariantBySku(eligibleVariants, page.url.searchParams.get('variant')) ?? defaultVariant,
  )
  const variantPresentation = $derived(getVariantPresentation(variant))
  const variantLabel = $derived(getVariantLabel(variant))
  const variantImageAltText = $derived(getVariantImageAltText(product.title, variantLabel))
  const configuredVariantImage = $derived(
    getVariantImage({
      fallbackAltText: variantImageAltText,
      variantSku: variant.sku,
      variantImages,
    }),
  )
  const variantImage = $derived(
    configuredVariantImage ??
      (eligibleVariants.length === 1 ? { altText: variantImageAltText, url: image } : null),
  )
  const priceDisplays = $derived(getVariantPriceDisplay(variant, region.currency_code, locale))
  const offers = $derived(priceDisplays.slice(1))
  const rankedOffers = $derived([...offers].sort((a, b) => a.unitAmount - b.unitAmount))
  const offerOptions = $derived(
    offers.map((offer) => ({
      label: `Min. ${offer.quantity} Stk.`,
      value: String(offer.quantity),
    })),
  )
  const cartItem = $derived(cart?.items?.find(({ variant_id }) => variant_id === variant.id))
  let quantity = $derived.by(() => {
    const variantId = variant.id
    return (
      cart?.items?.find(({ variant_id }) => variant_id === variantId)?.quantity ??
      rankedOffers[0]?.quantity ??
      1
    )
  })
  const quantityPriceDisplay = $derived(
    getVariantPriceDisplay(variant, region.currency_code, locale, quantity)[0],
  )
  const priceDisplay = $derived(quantityPriceDisplay ?? priceDisplays[0])
  const selectedOffer = $derived(
    offers
      .filter(
        (offer) => offer.quantity <= quantity && offer.unitAmount === priceDisplay?.unitAmount,
      )
      .at(-1),
  )
  function hasFreeShipping(totalAmount: number) {
    return region.currency_code === 'dkk' && totalAmount >= FREE_SHIPPING_MINIMUM_DKK
  }
  const selectorOptions = $derived(
    eligibleVariants.map((eligibleVariant) => ({
      label: getVariantLabel(eligibleVariant).replace(' — ', ' · '),
      price:
        getVariantPriceDisplay(eligibleVariant, region.currency_code, locale)[0]?.current ?? '',
      value: eligibleVariant.sku,
    })),
  )
  const variantFormParams = $derived(
    [...page.url.searchParams.entries()].filter(([name]) => name !== 'variant'),
  )
  const reviews = $derived(data.reviews)
  const visibleReviews = $derived(data.reviews.reviews)
  const { formattedAverageRating, reviewCountLabel } = $derived(reviewLabels(reviews, locale))
  const hasReviews = $derived(reviews.review_count > 0)
  const visibleReviewCount = $derived(reviews.offset + visibleReviews.length)
  const remainingReviewCount = $derived(Math.max(reviews.review_count - visibleReviewCount, 0))
  const hasMoreReviews = $derived(remainingReviewCount > 0)
  type QuantityActionSuccess = { success: true; quantity: number }

  let buttonState = $state<'default' | 'loading' | 'success' | 'error'>('default')
  let isFormSubmitting = $state(false)
  let isLoadingMoreReviews = $state(false)
  let reviewsLoadError = $state(false)

  const buttonText = $derived.by(() => {
    if (purchasesPaused) return 'KØB MIDLERTIDIGT PAUSET'
    if (isFormSubmitting && buttonState === 'default') return 'VENT...'
    if (buttonState === 'success') return cartItem ? 'OPDATERET!' : 'TILFØJET!'
    if (buttonState === 'error') return 'FEJL'
    return 'LÆG I KURV'
  })

  const buttonColorClass = $derived.by(() => {
    if (isFormSubmitting && buttonState === 'default') return 'bg-brand-blue/70'
    if (buttonState === 'success') return 'bg-green-600'
    if (buttonState === 'error') return 'bg-red-600'
    return 'bg-brand-blue'
  })

  function getCategoryHandle(): keyof typeof GA_CATEGORY_LABEL_BY_HANDLE | null {
    for (const category of product.categories ?? []) {
      if (
        category.handle === 'red' ||
        category.handle === 'white' ||
        category.handle === 'other' ||
        category.handle === 'packs'
      ) {
        return category.handle
      }
    }

    return null
  }

  function toGaItem(
    quantity: string,
    selectedVariant: EligibleProductVariant = variant,
  ): GaListItem {
    const handle = typeof product.handle === 'string' ? product.handle : null
    const staticData = handle && handle in vermouths ? vermouths[handle as Handle] : null
    const price = selectedVariant.calculated_price?.calculated_amount
    const categoryHandle = getCategoryHandle()

    return {
      item_id: product.id || GA_MISSING.itemId,
      item_name: product.title || GA_MISSING.itemName,
      price: price !== null && price !== undefined ? String(price) : GA_MISSING.price,
      item_brand: staticData?.brand || GA_MISSING.itemBrand,
      item_category: categoryHandle
        ? GA_CATEGORY_LABEL_BY_HANDLE[categoryHandle]
        : GA_MISSING.itemCategory,
      item_variant: getVariantLabel(selectedVariant),
      quantity,
    }
  }

  function selectVariant(event: Event & { currentTarget: HTMLInputElement }) {
    const selectedVariant = getVariantBySku(eligibleVariants, event.currentTarget.value)
    if (!selectedVariant) return

    buttonState = 'default'
    event.currentTarget.form?.requestSubmit()
  }

  function formatReviewDate(date: string) {
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(date))
  }

  async function loadMoreReviews() {
    const currentSlug = slug ?? product.handle
    if (!currentSlug || isLoadingMoreReviews || !hasMoreReviews) return

    isLoadingMoreReviews = true
    reviewsLoadError = false
    const nextSearchParams = new URLSearchParams(page.url.searchParams)
    const maxVisibleReviews = Math.max(reviews.review_count - reviews.offset, 0)
    nextSearchParams.set(
      'reviews_limit',
      String(Math.min(visibleReviews.length + REVIEWS_PAGE_SIZE, maxVisibleReviews)),
    )
    nextSearchParams.set('reviews_offset', String(reviews.offset))

    try {
      await goto(resolve(`/shop/${encodeURIComponent(currentSlug)}?${nextSearchParams}`), {
        keepFocus: true,
        noScroll: true,
        replaceState: true,
      })
    } catch (error) {
      console.error('load more product reviews failed with error: ', error)
      reviewsLoadError = true
    } finally {
      isLoadingMoreReviews = false
    }
  }

  function handleFormResult(result: ActionResult) {
    if (result.type === 'success') {
      const resultQuantity = (result.data as QuantityActionSuccess).quantity
      const previousQuantity = cartItem?.quantity ?? 0
      const quantityDelta = resultQuantity - previousQuantity

      if (quantityDelta > 0) {
        trackAddToCart({
          currency: region.currency_code.toUpperCase(),
          item: toGaItem(String(quantityDelta)),
        })
      }

      if (quantityDelta < 0) {
        trackRemoveFromCart({
          currency: region.currency_code.toUpperCase(),
          item: toGaItem(String(Math.abs(quantityDelta))),
        })
      }

      buttonState = 'success'
      setTimeout(() => {
        buttonState = 'default'
      }, 2000)
    } else {
      buttonState = 'error'
      setTimeout(() => {
        buttonState = 'default'
      }, 2000)
    }
  }

  afterNavigate(({ to }) => {
    const productSlug = slug ?? product.handle ?? ''
    const productPath = resolve(`/shop/${encodeURIComponent(productSlug)}`)
    if (to?.url.pathname !== productPath) return

    trackViewItem({
      currency: region.currency_code.toUpperCase(),
      item: toGaItem('1'),
    })
  })
</script>

{#snippet ratingStar(rating: number)}
  <span
    role="img"
    aria-label="{rating} ud af 5 stjerner"
    class="inline-grid size-12 shrink-0 place-items-center text-[0.875rem] font-bold leading-none text-brand-blue"
  >
    <img
      class="col-start-1 row-start-1 size-full"
      src="/awards/star.svg"
      alt=""
      width="48"
      height="48"
    />
    <span
      aria-hidden="true"
      class="col-start-1 row-start-1 translate-y-[0.075em] [text-box:trim-both_cap_alphabetic]"
      >{Math.round(rating)}</span
    >
  </span>
{/snippet}

<svelte:head>
  <link
    rel="canonical"
    href={`https://www.vermouth.nu/shop/${encodeURIComponent(product.handle ?? slug ?? '')}`}
  />
</svelte:head>

<Seo
  title={product.title}
  description={productDescription}
  image={variantImage ? `${variantImage.url}/w=800,h=800,fit=cover` : undefined}
  imageAlt={variantImage?.altText}
  url={`https://www.vermouth.nu/shop/${encodeURIComponent(product.handle ?? slug ?? '')}`}
/>

<Marquee text="{product.title} //" theme="red"></Marquee>

<section class="split-content border-b border-black lg:flex-row-reverse">
  <div class="copy">
    <div class="float-right ml-4 h-20 w-20">
      {#if priceDisplay?.savingsPercent}
        <div
          class="quantity-savings flex size-16 flex-col items-center justify-center rounded-full bg-white text-center text-xs font-bold leading-tight text-brand-red md:size-20"
          data-testid="quantity-savings"
          role="status"
          aria-label="Spar {priceDisplay.savingsPercent}%"
        >
          <span>Spar</span>
          <span>{priceDisplay.savingsPercent}%</span>
        </div>
      {/if}
    </div>
    {#if hasReviews}
      <div class="mb-1 flex">
        <a
          class="flex flex-wrap items-center gap-x-2 text-xs font-bold text-brand-blue sm:gap-x-3"
          aria-label={reviewCountLabel}
          aria-describedby="product-average-rating"
          href="#product-reviews"
        >
          <span
            id="product-average-rating"
            role="img"
            aria-label="{formattedAverageRating} ud af 5 stjerner"
            class="inline-flex items-center gap-1 sm:gap-2"
          >
            <span
              class="flex"
              style:mask-image="linear-gradient(to right, black {reviews.average_rating * 20}%,
              rgb(0 0 0 / 25%) 0)"
            >
              {#each [1, 2, 3, 4, 5] as star (star)}
                <img
                  class="size-5 sm:size-6"
                  src="/awards/star.svg"
                  alt=""
                  width="24"
                  height="24"
                />
              {/each}
            </span>
            {formattedAverageRating}/5
          </span>
          <span class="whitespace-nowrap underline underline-offset-2">{reviewCountLabel}</span>
        </a>
      </div>
    {/if}
    <p class="mb-6 text-xs font-bold">{product.subtitle}</p>
    <div class="mb-6">
      <p class="text-sm">
        {variantPresentation.packaging} · {variantPresentation.size} · {alcoholPercentage}
      </p>
      <h1 class="text-2xl">{product.title}</h1>
      <p class="text-xs font-bold">{origin}</p>
    </div>
    {#if priceDisplay}
      <div
        class="mb-6 flex flex-wrap items-baseline gap-x-3 gap-y-1"
        aria-live="polite"
        aria-atomic="true"
        data-testid="quantity-total"
      >
        <p class="whitespace-nowrap text-base font-bold">
          {priceDisplay.unit}/stk.
        </p>
        {#if priceDisplay.isDiscounted}
          <p class="whitespace-nowrap text-sm opacity-70">
            <span class="sr-only">Normalpris </span><s
              >{formatPrice(priceDisplay.originalUnitAmount!, region.currency_code, locale)}</s
            >
          </p>
        {/if}
        {#if quantityPriceDisplay}
          <div class="flex basis-full flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <p data-testid="quantity-total-caption">
              samlet pris {quantityPriceDisplay.current}
            </p>
            {#if hasFreeShipping(quantityPriceDisplay.totalAmount)}
              <span
                class="inline-flex items-center gap-1 whitespace-nowrap"
                data-testid="quantity-free-shipping"
                title="Gratis levering til pakkeshop"
                transition:fade={{ duration: $reduced_motion ? 0 : 150 }}
              >
                <img src={truckIcon} alt="" aria-hidden="true" class="size-4 shrink-0" />
                Fri Fragt
              </span>
            {/if}
          </div>
        {/if}
      </div>
    {/if}
    <div class="mb-4">
      <Form
        action="/kurv?/addOrUpdateItemQuantity"
        bind:isSubmitting={isFormSubmitting}
        onResult={handleFormResult}
      >
        <fieldset disabled={purchasesPaused}>
          <input name="variant_id" type="hidden" value={variant.id} />
          <input name="cart_item_id" type="hidden" value={cartItem?.id} />
          <div class="flex flex-wrap items-center justify-between gap-4">
            <button
              class="btn transition-colors duration-300 min-w-48 justify-center {buttonColorClass}"
              disabled={buttonState !== 'default' || isFormSubmitting}
              type="submit"
            >
              {buttonText}
            </button>
            {#key variant.id}
              <QuantitySelector min={1} name="quantity" aria-label="Antal" bind:value={quantity} />
            {/key}
          </div>
          {#if offers.length}
            <div class="quantity-offers mt-4">
              <RadioGroup
                groupLabel="Mængderabatter"
                name="volume-offer"
                options={offerOptions}
                selected={selectedOffer ? String(selectedOffer.quantity) : undefined}
                disabled={purchasesPaused || isFormSubmitting}
                onChange={(event) => {
                  quantity = Number(event.currentTarget.value)
                }}
              >
                {#snippet optionContent(option)}
                  {@const offer = offers.find((offer) => String(offer.quantity) === option.value)!}
                  {@const rank = rankedOffers.indexOf(offer)}
                  <div class="quantity-offer-content relative grid items-center gap-x-2 sm:gap-x-4">
                    <div class="min-w-0">
                      <p class="whitespace-nowrap font-bold">{option.label}</p>
                      <p class="whitespace-nowrap font-bold">
                        {offer.unit}/stk.
                      </p>
                      <p class="whitespace-nowrap text-[11px]">
                        samlet pris v. {offer.quantity} stk. {offer.current}
                      </p>
                    </div>
                    <div
                      class="quantity-offer-badges absolute inset-y-0 right-0 flex flex-col items-end justify-between gap-1 self-stretch"
                    >
                      {#if rank < 2}
                        <span
                          class="quantity-offer-badge inline-block whitespace-nowrap rounded-full bg-brand-blue px-1.5 py-0.5 text-[10px] font-bold text-white"
                        >
                          {rank === 0 ? 'Bedste Pris' : 'Mest Populære'}
                        </span>
                      {/if}
                      {#if hasFreeShipping(offer.totalAmount)}
                        <span
                          class="quantity-offer-shipping hidden items-center gap-1 whitespace-nowrap text-[10px] font-normal text-black"
                          title="Gratis levering til pakkeshop"
                        >
                          <img src={truckIcon} alt="" aria-hidden="true" class="size-4 shrink-0" />
                          Fri Fragt
                        </span>
                      {/if}
                    </div>
                    <p
                      class="quantity-offer-savings absolute right-0 top-[1.5em] whitespace-nowrap text-right font-bold text-brand-red"
                    >
                      Spar {offer.savingsPercent}%
                    </p>
                  </div>
                {/snippet}
              </RadioGroup>
            </div>
          {/if}
        </fieldset>
      </Form>
    </div>
    {#if eligibleVariants.length > 1}
      <div class="mb-6 mt-6">
        <form action={page.url.pathname} data-sveltekit-noscroll method="GET">
          {#each variantFormParams as [name, value], index (index)}
            <input type="hidden" {name} {value} />
          {/each}
          <RadioGroup
            groupLabel="Vælg format"
            layout="responsive-grid"
            name="variant"
            onChange={selectVariant}
            options={selectorOptions}
            selected={variant.sku}
          />
        </form>
      </div>
    {/if}
    <a
      class="block text-xs italic
      mb-10
      hover:font-bold"
      href={resolve('/forhandlere')}>KØB ELLER SMAG HER &#8594;</a
    >
    <h3 class="text-sm font-bold mb-4">{product.subtitle}</h3>
    <p class="text-sm mb-6">{productDescription}</p>
    <h3 class="text-sm font-bold mb-4">Smag & Duft</h3>
    <p class="text-sm mb-6">{taste}</p>
    <h3 class="text-sm font-bold mb-4">Anbefaling</h3>
    <p class="text-sm">{recommendation}</p>
  </div>
  <div
    id="award-bottle"
    class="relative flex w-full scroll-mt-[var(--header-height)] justify-center border-b border-black py-10 lg:basis-1/2 lg:items-center lg:border-0 lg:py-20"
  >
    {#if awards?.length}
      <div
        class="pointer-events-none absolute inset-y-[var(--inset)] left-4 z-10 [--inset:1rem] md:[--inset:2.5rem] md:max-lg:left-10 xl:left-auto xl:right-4"
      >
        <nav
          aria-label="Udmærkelser"
          class="pointer-events-auto sticky top-[calc(var(--header-height)+var(--inset))] flex flex-col gap-2 [--seal:clamp(2.875rem,10vw,4.75rem)] md:gap-4"
        >
          {#each awards as award, index (award.sourceUrl)}
            {@const label = `${awardResult(award)} – ${award.issuer}`}
            <a
              class="rounded-full focus-visible:outline focus-visible:outline-brand-blue motion-safe:transition-transform motion-safe:hover:scale-110"
              href="#award-result-{index}"
              title={label}
              aria-label={label}
            >
              <AwardIcon {award} />
            </a>
          {/each}
        </nav>
      </div>
    {/if}
    <div class="aspect-square w-full max-w-[896px] lg:mx-auto">
      {#key variant.sku}
        <img
          alt={variantImage?.altText ?? variantImageAltText}
          class="h-full w-full object-contain"
          srcset={variantImage ? squareSrcSet(variantImage.url) : undefined}
          src={variantImage ? `${variantImage.url}/w=400,h=400,fit=cover` : undefined}
          sizes="(max-width: 500px) 100vw, (max-width: 1792px) 50vw, 896px"
          width="896"
          height="896"
        />
      {/key}
    </div>
  </div>
</section>

<ul class="lg:grid lg:grid-cols-3 border-b border-black overflow-visible">
  <li class="relative aspect-square">
    <img
      alt={extraImages[0].altText}
      class="h-full w-full object-cover"
      width="400"
      height="400"
      loading="lazy"
      src="{extraImages[0].url}/w=800,h=800,fit=cover"
      srcset={squareSrcSet(extraImages[0].url)}
      sizes="(max-width: 400px) 100vw, (max-width: 800px) 50vw, 33vw"
    />
  </li>
  <li
    class="relative aspect-square flex flex-col justify-center border-x border-black max-lg:empty:hidden sm:max-lg:aspect-auto sm:max-lg:py-10"
  >
    {#if scores}
      <ProductSliders {scores} />
    {/if}
  </li>
  <li class="relative aspect-square">
    <img
      alt={extraImages[1].altText}
      class="h-full w-full object-cover"
      width="400"
      height="400"
      loading="lazy"
      src="{extraImages[1].url}/w=800,h=800,fit=cover"
      srcset={squareSrcSet(extraImages[1].url)}
      sizes="(max-width: 400px) 100vw, (max-width: 800px) 50vw, 33vw"
    />
  </li>
</ul>

{#if awards?.length}
  {#key product.id}
    <AwardSpotlight {awards} />
  {/key}
{/if}

{#if hasReviews}
  <section
    class="scroll-mt-[var(--header-height)] border-b border-black px-11 py-12 text-brand-blue lg:px-20 lg:py-20 2xl:px-32"
    id="product-reviews"
  >
    <div class="mb-12 flex items-end justify-between gap-6 border-b border-black pb-5">
      <h2 class="text-base font-bold uppercase md:text-lg">SMAGT &amp; VURDERET</h2>
      <div class="text-right">
        <p
          class="text-xl font-bold md:text-[3rem]/[3.5rem]"
          aria-label="{formattedAverageRating} ud af 5 stjerner"
        >
          {formattedAverageRating}/5
        </p>
        <p class="text-xs font-bold text-black">{reviewCountLabel}</p>
      </div>
    </div>
    <ul class="grid gap-10 lg:grid-cols-2" id="product-review-list">
      {#each visibleReviews as review (review.id)}
        <li
          class="grid gap-4 border-t border-black pt-6 first:border-t-0 lg:[&:nth-child(-n+2)]:border-t-0"
        >
          <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
            {@render ratingStar(review.rating)}
            <p class="text-xs font-bold text-black">{formatReviewDate(review.created_at)}</p>
          </div>
          {#if review.title}
            <h3 class="text-sm font-bold text-black">{review.title}</h3>
          {/if}
          {#if review.content}
            <p class="max-w-[40rem] text-sm text-black">{review.content}</p>
          {/if}
          {#if review.reviewer_name}
            <p class="text-xs font-bold text-black">- {review.reviewer_name}</p>
          {/if}
        </li>
      {/each}
    </ul>
    {#if hasMoreReviews}
      <div class="mt-12 flex justify-center">
        <button
          class="btn justify-center transition-colors disabled:cursor-not-allowed disabled:bg-brand-blue/60"
          type="button"
          disabled={isLoadingMoreReviews}
          onclick={loadMoreReviews}
          aria-controls="product-review-list"
        >
          {isLoadingMoreReviews ? 'HENTER...' : `VIS FLERE (${remainingReviewCount})`}
        </button>
      </div>
    {/if}
    {#if reviewsLoadError}
      <p class="mt-4 text-center text-xs font-bold text-black" aria-live="polite">
        Kunne ikke hente flere anmeldelser. Prøv igen.
      </p>
    {/if}
  </section>
{/if}

<section class="content md:hidden border-b border-black">
  <h2>VIL DU SMAGE FØR DU KØBER SÅ FRYGT EJ!</h2>
  <p>Du kan smage vores lækre dråber på et udvalg af barer & restauranter i København</p>
  <a class="btn" href={resolve('/inspiration')}>SE HVOR</a>
</section>

<Marquee text="ROJO // RØD //" theme="yellow"></Marquee>

<ul class="grid-layout border-b border-black">
  {#each red as { product, variant } (variant.sku)}
    <ProductGridItem
      currencyCode={region.currency_code}
      {locale}
      {product}
      reviewSummary={data.reviewSummaries[product.id]}
      {variant}
    />
  {/each}
</ul>

<Marquee text="BLANCO // HVID //" theme="blue"></Marquee>

<ul class="grid-layout border-b border-black">
  {#each white as { product, variant } (variant.sku)}
    <ProductGridItem
      currencyCode={region.currency_code}
      {locale}
      {product}
      reviewSummary={data.reviewSummaries[product.id]}
      {variant}
    />
  {/each}
</ul>

<Marquee text="ORANGE & ROSÉ //" theme="white"></Marquee>

<ul class="grid-layout border-b border-black">
  {#each other as { product, variant } (variant.sku)}
    <ProductGridItem
      currencyCode={region.currency_code}
      {locale}
      {product}
      reviewSummary={data.reviewSummaries[product.id]}
      {variant}
    />
  {/each}
</ul>

<Marquee text="BUNDLES // PAKKER //" theme="pink"></Marquee>

<ul class="grid-layout border-b border-black">
  {#each packs as { product, variant } (variant.sku)}
    <ProductGridItem
      currencyCode={region.currency_code}
      {locale}
      {product}
      reviewSummary={data.reviewSummaries[product.id]}
      {variant}
    />
  {/each}
</ul>

<section class="content md:hidden border-b border-black">
  <h2>VIDSTE DU AT VI TILBYDER</h2>
  <p>
    Vermouth smagninger til både private og firmaer. Den helt rigtige måde at komme igang med
    vermouth på.
  </p>
  <a class="btn" href="mailto:info@vermouth.nu">BOOK EN SMAGNING</a>
</section>

<section class="content hidden md:block border-b border-black">
  <h2>Inspiration</h2>
  <p>Op dit cocktails-game med Vermouth</p>
  <a class="btn" href={resolve('/inspiration')}>DYK NED I VORES MANGE DRINKSOPSKRIFTER</a>
</section>

<style>
  .quantity-offers {
    container-type: inline-size;
  }

  .quantity-offer-badge {
    translate: 0.5rem -0.5rem;
  }

  @container (min-width: 360px) {
    .quantity-offer-shipping {
      display: inline-flex;
    }
  }

  @container (min-width: 520px) {
    .quantity-offer-content {
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) 5rem;
    }

    .quantity-offer-badges,
    .quantity-offer-savings {
      position: static;
    }

    .quantity-offer-badges {
      align-items: flex-start;
    }

    .quantity-offer-badge {
      translate: none;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .quantity-savings {
      animation: savings-appear 220ms cubic-bezier(0.16, 1, 0.3, 1) both;
    }
  }

  @keyframes savings-appear {
    from {
      opacity: 0;
      transform: scale(0.65);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }
</style>
