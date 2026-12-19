<script module lang="ts">
  import type { ProductAward } from '$lib/data/products'

  const MEDAL_ICONS = {
    'Grand Gold': 'gold.svg',
    Guld: 'gold.svg',
    Sølv: 'silver.svg',
    Bronze: 'bronze.svg',
  }

  export function awardIconFile(award: ProductAward) {
    if (award.kind === 'medal') return award.artwork ?? MEDAL_ICONS[award.medal]
    return award.kind === 'score' ? 'points.svg' : 'trophy.svg'
  }

  export function awardResult(award: ProductAward) {
    if (award.kind === 'score') return `${award.points} point`
    if (award.kind === 'prize') return 'Præmie'
    return award.points === undefined ? award.medal : `${award.medal} · ${award.points} point`
  }
</script>

<script lang="ts">
  const { award, spotlight = false }: { award: ProductAward; spotlight?: boolean } = $props()
</script>

<span
  aria-hidden="true"
  class="relative grid size-[var(--seal)] shrink-0 grid-cols-1 grid-rows-1 place-items-center text-center font-bold leading-none text-brand-blue"
>
  <img
    class="col-start-1 row-start-1 size-full object-contain"
    src={award.kind === 'score' && spotlight
      ? '/awards/points-on-blue.svg'
      : `/awards/${awardIconFile(award)}`}
    width="96"
    height="96"
    alt=""
  />
  {#if award.kind === 'score'}
    <span
      class={[
        'col-start-1 row-start-1 text-[length:calc(var(--seal)*0.34)]',
        // Cover the check mark in the original yellow seal.
        !spotlight && 'grid aspect-square w-[58%] place-items-center rounded-full bg-[#f2c14e]',
      ]}>{award.points}</span
    >
  {/if}
</span>

<style>
  img[src$='iwsc-2018-silver-outstanding.jpg'] {
    mask: url('/awards/iwsc-2018-mask.svg') center / contain no-repeat;
  }
</style>
