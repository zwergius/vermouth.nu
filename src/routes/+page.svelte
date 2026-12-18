<script lang="ts">
  import type { PageProps } from './$types'
  import viewport from '$lib/actions/use-viewport-action'
  import { squareSrcSet } from '$lib/helpers/images'
  import { getVariantGridItems } from '$lib/helpers/product-variants'
  import Marquee from '$lib/components/marquee.svelte'
  import ProductGridItem from '$lib/components/product-grid/product-grid-item.svelte'
  import Seo from '$lib/components/SEO.svelte'
  import Hero from '$lib/components/hero.svelte'
  import { resolve } from '$app/paths'

  const { data }: PageProps = $props()
  const { locale, region } = $derived(data)
  const favoriteVariants = $derived(getVariantGridItems(data.products))

  const founders = [
    {
      name: 'Christoffer',
      imgUrl:
        'https://imagedelivery.net/rOTc9tKCTQBc9ztkiBTX_w/c77c1d6b-2534-47a3-9e89-d11fe226d800',
    },
    {
      name: 'Christian',
      imgUrl:
        'https://imagedelivery.net/rOTc9tKCTQBc9ztkiBTX_w/833e24b8-8f2b-448b-c1c4-b9c8cdf6a300',
    },
    {
      name: 'Thomas',
      imgUrl:
        'https://imagedelivery.net/rOTc9tKCTQBc9ztkiBTX_w/cf316167-9d07-4a5f-b35f-367b41af4700',
    },
  ]

  function onExit(e: CustomEvent) {
    const img = e.currentTarget as HTMLElement
    img.classList.add('opacity-0')
  }

  function onEnter(e: CustomEvent) {
    const img = e.currentTarget as HTMLElement
    img.classList.remove('opacity-0')
  }
</script>

<Seo
  title="Hjem"
  description="Vermouth // Fra Kikset til Cool"
  image="https://imagedelivery.net/rOTc9tKCTQBc9ztkiBTX_w/d3d60012-4235-4e75-db02-9fd01421f100/public"
  imageAlt="Vermouth.Nu Founders"
/>

<a class="block" href={resolve('/shop/sardino-rojo?variant=sardino-rojo-75cl-bottle')}>
  <Hero
    images={[
      {
        desktop:
          'https://imagedelivery.net/rOTc9tKCTQBc9ztkiBTX_w/c25f615d-4853-4bcd-096c-d8a92e9c2300',
        tablet:
          'https://imagedelivery.net/rOTc9tKCTQBc9ztkiBTX_w/61953ada-c997-4ec7-5412-5e6b490ddc00',
        mobile:
          'https://imagedelivery.net/rOTc9tKCTQBc9ztkiBTX_w/eb42a8d5-286d-467c-ca6e-b726e2039b00',
      },
    ]}
    alt=""
  >
    <span class="sr-only">Sardino Rojo – klasse vermouth til kongepris. Spar 34%, kun 119,-.</span>
  </Hero>
</a>

<Marquee text="FAVORITTER //" theme="yellow"></Marquee>

<ul class="grid-layout border-b border-black">
  {#each favoriteVariants as { product, variant } (variant.sku)}
    <ProductGridItem
      currencyCode={region.currency_code}
      {locale}
      {product}
      reviewSummary={data.reviewSummaries[product.id]}
      {variant}
    />
  {/each}
</ul>

<section class="content border-b border-black">
  <h2>HVILKEN FARVE ER DIN FAVORIT?</h2>
  <p class="mb-6">
    Rojo, Blanco, Orange eller Rosa?<br />
    Vi har det&nbsp;<span class="underline">hele</span>.
  </p>
  <a class="btn" href={resolve('/shop')}>SE HELE UDVALGET</a>
</section>

<Marquee text="VERMOUTH ER FOR ALLE //" theme="red"></Marquee>

<section class="content border-b border-black">
  <h2>ENDNU IKKE FAN AF VERMOUTH?</h2>
  <p class="mb-6">
    .. Måske har du bare ikke mødt den helt rigtige<br />
    endnu. Fortvivl ikke! Lad os hjælpe dig med at<br />
    opdage og nyde vermouth.
  </p>
  <a class="btn" href={resolve('/forhandlere')}>SE HVOR</a>
</section>

<section class="split-content border-b border-black">
  <div class="copy">
    <div class="my-auto flex-1">
      <h2>INSPIRATION</h2>
      <p class="mb-6 md:mb-8">
        Skift ginen ud:<br />Sådan laver du den perfekte vermouth & tonic og meget mere..
      </p>
      <a class="btn" href={resolve('/inspiration')}>DRINKSOPSKRIFTER</a>
    </div>
  </div>

  <div class="md:flex md:items-center md:p-11">
    <img
      alt="Cocktail & Olives"
      class="h-full w-full"
      src="https://imagedelivery.net/rOTc9tKCTQBc9ztkiBTX_w/9919bc7c-d806-41fa-2af1-98ac6aca7b00/w=400,h=400,fit=cover"
      srcset={squareSrcSet(
        'https://imagedelivery.net/rOTc9tKCTQBc9ztkiBTX_w/9919bc7c-d806-41fa-2af1-98ac6aca7b00',
      )}
      sizes="(max-width: 400px) 100vw, (max-width: 800px) 50vw, 33vw"
    />
  </div>
</section>

<Marquee text="HVEM ER VERMOUTH VENNERNE //"></Marquee>

<section class="border-b border-black px-4 py-16 text-center md:px-11 lg:text-left">
  <div class="lg:w-7/12">
    <h2>OM OS</h2>
    <p class="mb-6 md:mb-8">
      Vermouth.nu er skabt af tre passionerede danske venner, Thomas, Christoffer og Christian, der
      alle blev betaget af Spaniens uforlignelige vermouth-kultur. Inspireret af denne spanske
      livsstil, men frustrerede over det begrænsede udvalg i Danmark, besluttede vi at tage sagen i
      egen hånd.
    </p>
    <p class="mb-6 md:mb-8">
      Med kærlighed til urterne og en drøm om at bringe ægte spansk vermouth til danske hjem,
      importerer vi nu de mest udsøgte flasker, der emmer af spansk charme og passion. ¡Salud!
    </p>
    <a class="btn" href={resolve('/om-os')}>LÆS MERE</a>
  </div>
</section>

<ul class="founding-fathers md:grid md:grid-cols-3 border-b border-black">
  {#each founders as { name, imgUrl } (name)}
    <li class="relative aspect-square">
      <img
        alt={name}
        class="h-full w-full object-cover opacity-0 transition-opacity"
        use:viewport
        onenterViewport={onEnter}
        onexitViewport={onExit}
        width="400"
        height="400"
        loading="lazy"
        src="{imgUrl}/w=800,h=800,fit=cover"
        srcset={squareSrcSet(imgUrl)}
        sizes="(max-width: 400px) 100vw, (max-width: 800px) 50vw, 33vw"
      />
      <span class="text-4xl absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white"
        >{name}</span
      >
    </li>
  {/each}
</ul>

<style lang="postcss">
  h2 {
    @apply mb-6 text-xs;
  }
  @media (hover: hover) {
    .founding-fathers > li:hover > img {
      @apply opacity-100;
    }
  }
</style>
