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
    const target = (index + awards.length) % awards.length
    track.scrollTo({ left: target * track.clientWidth })
  }

  function updateActiveSlide() {
    const nearest = Math.round(track.scrollLeft / track.clientWidth)
    active = Math.max(0, Math.min(awards.length - 1, nearest))
  }
</script>

{#snippet source(award: ProductAward, useAction = false)}
  <a
    class="underline decoration-1 underline-offset-4 hover:text-brand-pink focus-visible:outline"
    href={award.sourceUrl}
    rel="external noopener"
  >
    {useAction ? 'Se vurderingen' : award.issuer}<span aria-hidden="true">&nbsp;↗</span>
  </a>
{/snippet}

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
        class="flex min-h-[22rem] w-full shrink-0 snap-center flex-col items-center justify-center gap-4 px-6 py-16 text-center [--seal:5.25rem] md:min-h-[clamp(25rem,31.5vw,36rem)] md:px-32 md:py-24 md:[--seal:6rem]"
      >
        <AwardIcon {award} spotlight />
        <div class="max-w-[52rem] space-y-3 text-balance">
          {#if award.kind === 'score'}
            <h3 class="text-[clamp(1.375rem,2.1vw,2.125rem)] font-bold leading-tight">
              <span class="sr-only">{awardResult(award)} · </span>{award.caption ?? award.issuer}
            </h3>
            <p class="text-sm md:text-[1.25rem]/[1.6]">
              {@render source(award, !award.caption)}
              {#if award.year}
                · {award.year}{/if}
            </p>
          {:else}
            <h3 class="text-[clamp(1.5rem,2.1vw,2.125rem)] font-bold leading-tight">
              {awardResult(award)} · {award.year}
            </h3>
            <p class="text-sm md:text-[1.25rem]/[1.6]">{@render source(award)}</p>
            {#if award.caption}<p class="text-sm text-brand-pink">{award.caption}</p>{/if}
          {/if}
        </div>
      </div>
    {/each}
  </div>
  {#if awards.length > 1}
    <div
      class="absolute inset-x-0 bottom-3 mx-auto flex w-fit items-center gap-2 text-sm sm:bottom-5"
    >
      <button
        type="button"
        class="size-10 touch-manipulation rounded-full border border-white/60 hover:bg-white/20"
        aria-label="Forrige udmærkelse"
        onclick={() => show(active - 1)}>←</button
      >
      {#each awards as award, index (award.sourceUrl)}
        <button
          type="button"
          aria-label="Vis {award.issuer}"
          aria-current={index === active ? 'true' : undefined}
          onclick={() => show(index)}
          class="grid size-6 touch-manipulation place-items-center"
        >
          <span
            class={[
              'size-2.5 rounded-full border border-brand-pink',
              index === active && 'scale-125 bg-brand-pink',
            ]}
          ></span>
        </button>
      {/each}
      <button
        type="button"
        class="size-10 touch-manipulation rounded-full border border-white/60 hover:bg-white/20"
        aria-label="Næste udmærkelse"
        onclick={() => show(active + 1)}>→</button
      >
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
