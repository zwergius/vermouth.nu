<script lang="ts">
  import type { ProductAward } from '$lib/data/products'
  import { reduced_motion } from '$lib/actions/reduced-motion'
  import AwardIcon, { awardResult } from '$lib/components/award-icon.svelte'

  const { awards }: { awards: ProductAward[] } = $props()
  let active = $state(0)
  let track: HTMLDivElement
  let inView = $state(false)
  let hovering = $state(false)
  let paused = $state(false)
  let visibilityState = $state<DocumentVisibilityState>()
  const canRotate = $derived(awards.length > 1 && !$reduced_motion)
  const rotating = $derived(
    canRotate && inView && visibilityState === 'visible' && !hovering && !paused,
  )

  function advanceAward() {
    const next = (active + 1) % awards.length
    // Avoid scrolling backwards through every medal when the last one wraps.
    track.scrollTo({
      left: next * track.clientWidth,
      behavior: next === 0 ? 'instant' : 'auto',
    })
  }

  function setupSlides(element: HTMLDivElement) {
    track = element
    // Restore a linked result when the page hydrates after the browser's initial jump.
    const linked = Array.from(track.children).findIndex(
      (slide) => slide.id === location.hash.slice(1),
    )
    if (linked !== -1) track.scrollTo({ left: linked * track.clientWidth, behavior: 'instant' })
    updateActiveSlide()

    if (awards.length < 2) return
    const observer = new IntersectionObserver(
      ([entry]) => (inView = entry.intersectionRatio >= 0.5),
      { threshold: 0.5 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }

  function selectAward(index: number) {
    paused = true
    track.scrollTo({ left: index * track.clientWidth })
  }

  function toggleRotation() {
    paused = !paused
    // Play should work even while the pointer is still over the control.
    hovering = false
  }

  function updateActiveSlide() {
    const nearest = Math.round(track.scrollLeft / track.clientWidth)
    active = Math.max(0, Math.min(awards.length - 1, nearest))
  }
</script>

<svelte:document bind:visibilityState />

<section
  id="award-results"
  aria-label="Udmærkelser og vurderinger"
  aria-roledescription={awards.length > 1 ? 'karrusel' : undefined}
  class="relative scroll-mt-[var(--header-height)] border-b border-black bg-brand-blue text-white"
  onpointerenter={() => (hovering = true)}
  onpointerleave={() => (hovering = false)}
>
  {#if canRotate}
    <button
      type="button"
      class="absolute bottom-8 right-3 grid size-11 place-items-center rounded-full text-white/80 hover:text-white focus-visible:outline md:bottom-10 md:right-8"
      aria-label={paused ? 'Start automatisk visning' : 'Sæt automatisk visning på pause'}
      onclick={toggleRotation}
    >
      <svg
        class="pointer-events-none size-6"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" stroke-width="1.5" />
        {#if paused}
          <path d="M10 7.5 17 12l-7 4.5Z" />
        {:else}
          <path d="M8.5 7.5H11v9H8.5zM13 7.5h2.5v9H13z" />
        {/if}
      </svg>
    </button>
  {/if}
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
              onfocus={() => (paused = true)}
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
          onfocus={() => (paused = true)}
          onclick={() => selectAward(index)}
          class={[
            'group/award grid size-11 touch-manipulation place-items-center focus-visible:outline',
            index !== active && 'opacity-75 hover:opacity-100',
          ]}
        >
          <span
            class={[
              'relative border-b-[3px] pb-1 motion-safe:transition-transform',
              index === active ? 'scale-[1.2] border-brand-pink/40' : 'border-transparent',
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
            {#if index === active}
              <span
                aria-hidden="true"
                class="award-progress absolute inset-x-0 top-full h-[3px] origin-left bg-brand-pink"
                style:animation-play-state={rotating ? 'running' : 'paused'}
                onanimationend={advanceAward}
              ></span>
            {/if}
          </span>
        </button>
      {/each}
    </div>
    <span class="sr-only" role="status" aria-live={rotating ? 'off' : 'polite'}
      >{active + 1} af {awards.length} · {awards[active]?.issuer}</span
    >
  {/if}
</section>

<style>
  @media (prefers-reduced-motion: no-preference) {
    .award-progress {
      animation: fill-underline 5s linear both;
    }
  }

  @keyframes fill-underline {
    from {
      transform: scaleX(0);
    }
  }

  /* A slide's scroll margin is clipped by the horizontal scroll container. */
  :global(html):has(#award-results :target) {
    scroll-padding-top: var(--header-height);
  }
</style>
