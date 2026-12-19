<script lang="ts">
  import type { ProductAward } from '$lib/data/products'
  import AwardIcon, { awardResult } from '$lib/components/award-icon.svelte'

  const { awards }: { awards: ProductAward[] } = $props()
  let active = $state(0)
  let track: HTMLDivElement

  function setupSlides(element: HTMLDivElement) {
    track = element
    // Restore a linked result when the page hydrates after the browser's initial jump.
    const linked = Array.from(track.children).findIndex(
      (slide) => slide.id === location.hash.slice(1),
    )
    if (linked !== -1) track.scrollTo({ left: linked * track.clientWidth, behavior: 'instant' })
    updateActiveSlide()
  }

  function show(index: number) {
    track.scrollTo({ left: index * track.clientWidth })
  }

  function updateActiveSlide() {
    const nearest = Math.round(track.scrollLeft / track.clientWidth)
    active = Math.max(0, Math.min(awards.length - 1, nearest))
  }
</script>

<section
  id="award-results"
  aria-label="Udmærkelser og vurderinger"
  aria-roledescription={awards.length > 1 ? 'karrusel' : undefined}
  class="relative scroll-mt-[var(--header-height)] border-b border-black bg-brand-blue text-white"
>
  <div
    {@attach setupSlides}
    class="relative flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth [scrollbar-width:none]"
    onscroll={updateActiveSlide}
  >
    {#each awards as award, index (award.sourceUrl)}
      <div
        id="award-result-{index}"
        role="group"
        aria-roledescription={awards.length > 1 ? 'dias' : undefined}
        aria-label="{index + 1} af {awards.length}"
        class={[
          'flex w-full shrink-0 snap-center flex-col items-center justify-center gap-6 px-6 pt-12 text-center [--seal:7.5rem] md:flex-row md:gap-12 md:px-12 md:pt-16 md:text-left md:[--seal:clamp(9rem,14vw,12rem)]',
          awards.length > 1 ? 'pb-8 md:pb-12' : 'pb-12 md:pb-16',
        ]}
      >
        <AwardIcon {award} spotlight />
        <div class="w-full max-w-[34rem] space-y-3 text-balance">
          {#if award.year}
            <p class="text-sm font-bold tracking-widest">{award.year}</p>
          {/if}
          <h3 class="text-[clamp(2rem,4vw,4rem)] font-bold leading-[1.08]">
            {#if award.kind === 'score'}
              <span class="sr-only">{awardResult(award)} · </span>{award.caption ?? award.issuer}
            {:else}
              {awardResult(award)}
            {/if}
          </h3>
          {#if award.kind !== 'score' && award.caption}
            <p class="text-sm">{award.caption}</p>
          {/if}
          <p class="text-sm md:text-[1.125rem]/[1.6]">
            <a
              class="underline decoration-1 underline-offset-4 hover:decoration-2 focus-visible:outline"
              href={award.sourceUrl}
              rel="external noopener"
            >
              {award.kind === 'score' && !award.caption ? 'Se vurderingen' : award.issuer}<span
                aria-hidden="true">&nbsp;↗</span
              >
            </a>
          </p>
        </div>
      </div>
    {/each}
  </div>
  {#if awards.length > 1}
    <div class="flex justify-center pb-8 [--seal:clamp(1.375rem,6vw,1.75rem)] sm:gap-1 md:pb-10">
      {#each awards as award, index (award.sourceUrl)}
        <button
          type="button"
          aria-label="Vis {award.issuer}"
          aria-controls="award-result-{index}"
          aria-current={index === active ? 'true' : undefined}
          onclick={() => show(index)}
          class={[
            'group/award grid size-11 touch-manipulation place-items-center focus-visible:outline',
            index !== active && 'opacity-75 hover:opacity-100',
          ]}
        >
          <span
            class={[
              'border-b-[3px] pb-1 motion-safe:transition-transform',
              index === active ? 'scale-[1.2] border-brand-pink' : 'border-transparent',
            ]}
          >
            <span
              class={[
                'block motion-safe:transition-transform motion-safe:group-hover/award:-translate-y-1',
                // Offset the score SVG's padding without stretching its underline.
                award.kind === 'score' && 'scale-[1.2]',
              ]}
            >
              <AwardIcon {award} spotlight />
            </span>
          </span>
        </button>
      {/each}
    </div>
    <span class="sr-only" role="status"
      >{active + 1} af {awards.length} · {awards[active]?.issuer}</span
    >
  {/if}
</section>

<style>
  /* A slide's scroll margin is clipped by the horizontal scroll container. */
  :global(html):has(#award-results :target) {
    scroll-padding-top: var(--header-height);
  }
</style>
