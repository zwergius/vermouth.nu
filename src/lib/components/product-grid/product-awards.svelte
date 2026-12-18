<script module lang="ts">
  import type { ProductAward, ReviewSummary } from '$lib/data/products'

  // Older browsers can still follow the source links without a preview.
  if (
    typeof HTMLElement !== 'undefined' &&
    'popover' in HTMLElement.prototype &&
    !('interestForElement' in HTMLButtonElement.prototype)
  ) {
    void import('interestfor')
  }

  export type ReviewBadge = {
    kind: 'reviews'
    stars: number
    label: string
    issuer: string
    sourceUrl: `/shop/${string}#product-reviews`
  }

  export function reviewLabels(reviews: ReviewSummary, locale: string) {
    const average = Math.round(reviews.average_rating * 10) / 10
    return {
      formattedAverageRating: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
        average,
      ),
      reviewCountLabel: `${reviews.review_count} ${reviews.review_count === 1 ? 'anmeldelse' : 'anmeldelser'}`,
    }
  }
</script>

<script lang="ts">
  import { resolve } from '$app/paths'

  type Result = ProductAward | ReviewBadge

  const { awards, detailed = false }: { awards: Result[]; detailed?: boolean } = $props()
  const id = $props.id()

  const MEDAL_ICONS = {
    'Grand Gold': 'gold.svg',
    Guld: 'gold.svg',
    Sølv: 'silver.svg',
    Bronze: 'bronze.svg',
  }

  function getAwardLabelAndIcon(award: Result) {
    switch (award.kind) {
      case 'medal':
        return {
          label: award.medal,
          icon: award.artwork ?? MEDAL_ICONS[award.medal],
        }
      case 'score':
        return { label: `${award.points} point`, icon: 'points.svg' }
      case 'prize':
        return { label: 'Præmie', icon: 'trophy.svg' }
      case 'reviews':
        return { label: award.label, icon: 'star.svg' }
    }
  }

  function getAwardLinkAttributes(award: Result) {
    if (award.kind === 'reviews') {
      return { href: resolve(award.sourceUrl), 'data-sveltekit-preload-data': 'tap' as const }
    }

    return {
      href: award.sourceUrl,
      target: detailed ? undefined : '_blank',
      rel: 'external noopener',
    }
  }

  function formatAwardResult(award: Result, label: string) {
    if (award.kind === 'reviews') return label
    const result =
      award.kind === 'medal' && award.points !== undefined
        ? `${label} · ${award.points} point`
        : label
    return award.year ? `${result} · ${award.year}` : result
  }
</script>

{#snippet awardResultAndIssuer(award: Result, icon: string, label: string)}
  <img
    class="size-14 shrink-0 object-contain"
    src="/awards/{icon}"
    alt=""
    width="56"
    height="56"
    loading="lazy"
  />
  <div>
    <strong class="block text-[0.9375rem]">{formatAwardResult(award, label)}</strong>
    {#if detailed && award.kind !== 'reviews'}
      <a class="underline underline-offset-2" {...getAwardLinkAttributes(award)}>
        {award.issuer}
      </a>
    {:else}
      {award.issuer}
    {/if}
    {#if award.kind !== 'reviews' && award.caption}
      <p class="italic">{award.caption}</p>
    {/if}
  </div>
{/snippet}

{#snippet gridBadge(award: Result, index: number)}
  {@const { label, icon } = getAwardLabelAndIcon(award)}
  {@const issuer = award.kind === 'reviews' ? award.issuer : (award.shortIssuer ?? award.issuer)}
  {@const hintId = `award-${id}-${index}`}
  {@const link = getAwardLinkAttributes(award)}
  <li>
    <a
      class="badge grid w-[3.75rem] place-items-center rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue"
      {...link}
      interestfor={hintId}
      aria-describedby={hintId}
      style:anchor-name="--{hintId}"
    >
      <img
        class={[
          'col-start-1 row-start-1 size-[var(--award-size)]',
          award.kind === 'reviews' && 'scale-125',
        ]}
        src="/awards/{icon}"
        alt={`${label} – ${issuer}`}
        width="48"
        height="48"
        loading="lazy"
      />
      {#if award.kind === 'score' || award.kind === 'reviews'}
        <strong
          class={[
            'pointer-events-none col-start-1 row-start-1 text-[length:calc(var(--award-size)*0.34)] leading-none',
            award.kind === 'score'
              ? 'points grid aspect-square w-[calc(var(--award-size)*0.58)] place-items-center rounded-full bg-[#f2c14e]'
              : 'translate-y-[0.075em] [text-box:trim-both_cap_alphabetic]',
          ]}
          aria-hidden="true">{award.kind === 'score' ? award.points : award.stars}</strong
        >
      {/if}
      {#if link.target === '_blank'}
        <span class="sr-only"> (åbner i en ny fane)</span>
      {/if}
    </a>
    <div
      id={hintId}
      popover="hint"
      role="tooltip"
      class="award-preview fixed hidden w-max max-w-[calc(100cqw+0.75rem)] items-center gap-3 overflow-visible rounded-lg border border-current bg-white px-3.5 py-2.5 text-left text-[0.8125rem] leading-[1.4] text-brand-blue shadow-[0_2px_6px_rgb(0_0_0_/_10%)]"
      style:position-anchor="--{hintId}"
      style:--row={index}
    >
      {@render awardResultAndIssuer(award, icon, label)}
    </div>
  </li>
{/snippet}

<ul
  class={[
    'text-brand-blue',
    detailed
      ? 'results mx-auto grid max-w-[38rem] grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-x-4 gap-y-6 text-[0.8125rem] leading-[1.4]'
      : 'awards absolute left-0 top-3 z-20 flex flex-col gap-[var(--award-gap)] transition-opacity duration-[var(--filter-duration)] ease-in-out',
  ]}
  aria-label="Udmærkelser og vurderinger"
>
  {#each awards as award, index (award.sourceUrl)}
    {#if detailed}
      {@const { label, icon } = getAwardLabelAndIcon(award)}
      <li class="flex items-start gap-3 only:justify-self-center">
        {@render awardResultAndIssuer(award, icon, label)}
      </li>
    {:else}
      {@render gridBadge(award, index)}
    {/if}
  {/each}
</ul>

<style lang="postcss">
  .badge {
    --interest-delay-start: 0.1s;
    --interest-delay-end: 0.12s;
    interest-delay: var(--interest-delay-start) var(--interest-delay-end);
  }

  .award-preview:popover-open {
    @apply flex;
  }

  /* Keep the browser's centered popover placement without CSS anchor support. */
  @supports (top: anchor(center)) {
    .award-preview {
      --center: calc(var(--row) * (var(--award-size) + var(--award-gap)) + var(--award-size) / 2);
      --arrow: min(var(--center), 3rem);
      inset: auto;
      margin: 0;
      top: anchor(center);
      left: anchor(right);
      transform: translateY(calc(-1 * var(--arrow)));
    }

    /* Let wrapped text grow upwards, keeping the arrow beside its icon. */
    @container (width < 24rem) {
      .award-preview {
        --arrow: min(var(--center), 100% - 0.75rem);
      }
    }

    .award-preview::before {
      @apply absolute -left-px size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border-b border-l border-current bg-inherit;
      content: '';
      top: var(--arrow);
    }
  }

  /* Keep the silver disc and ribbon, including the white lettering inside them. */
  img[src$='iwsc-2018-silver-outstanding.jpg'] {
    object-fit: contain;
    mask: url('/awards/iwsc-2018-mask.svg') center / contain no-repeat;
  }

  @media (hover: hover) {
    /* A narrow card doesn't leave enough space beside the centered buy button. */
    @container (width < 340px) {
      :global(.grid-item:hover) .awards:not(:hover, :focus-within) {
        @apply opacity-0;
      }
    }
  }
</style>
