import { vermouths } from '../src/lib/data/products'
import { expect, test } from './fixtures'

const cancellationRequestActionData =
  // SvelteKit serializes ActionResult data with devalue before use:enhance deserializes it.
  '[{"action":1,"message":2,"submittedAt":3,"success":4,"values":5},"cancellationRequest","Din fortrydelse er modtaget.","2026-06-28T07:25:00.000Z",true,{"customerName":6,"email":7,"message":8,"orderReference":9},"Karla Kunde","kunde@example.com","Jeg vil fortryde købet.","1001"]'

function getActionResultResponse() {
  return JSON.stringify({
    type: 'success',
    status: 200,
    data: cancellationRequestActionData,
  })
}

async function mockCancellationRequestAction(page: import('@playwright/test').Page) {
  await page.route('**/ordrer/fortryd?**', async (route) => {
    const request = route.request()

    if (
      request.method() !== 'POST' ||
      request.headers()['x-sveltekit-action'] !== 'true' ||
      !request.url().includes('/submit')
    ) {
      await route.continue()
      return
    }

    await route.fulfill({
      body: getActionResultResponse(),
      contentType: 'application/json',
      status: 200,
    })
  })
}

const productReviews = [
  {
    id: 'review-test-4',
    rating: 4,
    title: 'God med tonic og appelsin',
    content: 'Super flot farve og god duft.',
    reviewer_name: 'Testkunde D',
    created_at: '2026-06-24T10:00:00.000Z',
  },
  {
    id: 'review-test-3',
    rating: 5,
    title: 'Klar favorit til fredag',
    content: 'Den har præcis den maritime friskhed jeg håbede på.',
    reviewer_name: 'Testkunde C',
    created_at: '2026-06-24T09:00:00.000Z',
  },
  {
    id: 'review-test-2',
    rating: 4,
    title: 'Flot balance og god bitterhed',
    content: 'Meget nem at servere direkte fra køleskabet.',
    reviewer_name: 'Testkunde B',
    created_at: '2026-06-24T08:00:00.000Z',
  },
  {
    id: 'review-test-1',
    rating: 5,
    title: 'Perfekt til en stille aperitif',
    content: 'Frisk, bitter og rund på den helt rigtige måde.',
    reviewer_name: 'Testkunde A',
    created_at: '2026-06-24T07:00:00.000Z',
  },
]

const sardinoRojoProduct = {
  id: 'prod_test_sardino_rojo',
  title: 'Sardino Rojo',
  handle: 'sardino-rojo',
  subtitle: 'Sømandens foretrukne',
  description:
    'Sardino slår sig selv op på at være en maritim vermouth, den kommer helt fra den Spanske vestkyst.',
  categories: [{ id: 'pcat_test_red', handle: 'red', name: 'Red' }],
  variants: [
    {
      id: 'variant_test_sardino_rojo',
      sku: 'sardino-rojo-75cl-bottle',
      title: 'Flaske',
      variant_rank: 0,
      options: [{ value: '75 cl', option: { title: 'Size' } }],
      calculated_price: {
        calculated_amount: 195,
        original_amount: 195,
      },
    },
    {
      id: 'variant_test_sardino_rojo_box',
      sku: 'sardino-rojo-5l-bag-in-box',
      title: 'Bag-in-Box',
      variant_rank: 1,
      options: [{ value: '5 L', option: { title: 'Size' } }],
      calculated_price: {
        calculated_amount: 800,
        original_amount: 800,
      },
    },
  ],
}

const catalogVariants = {
  '7-artemisiae': [{ sku: '7-artemisiae-75cl-bottle', label: 'Flaske — 75 cl' }],
  'forzudo-rojo': [
    { sku: 'forzudo-rojo-100cl-bottle', label: 'Flaske — 100 cl' },
    { sku: 'forzudo-rojo-3l-bag-in-box', label: 'Bag-in-Box — 3 L' },
  ],
  'forzudo-blanco': [
    { sku: 'forzudo-blanco-100cl-bottle', label: 'Flaske — 100 cl' },
    { sku: 'forzudo-blanco-3l-bag-in-box', label: 'Bag-in-Box — 3 L' },
  ],
  'forzudo-combo': [{ sku: 'forzudo-combo-2x100cl-pack', label: 'Pakke — 2 × 100 cl' }],
  'sardino-rojo': [
    { sku: 'sardino-rojo-75cl-bottle', label: 'Flaske — 75 cl' },
    { sku: 'sardino-rojo-5l-bag-in-box', label: 'Bag-in-Box — 5 L' },
  ],
  'sardino-blanco': [
    { sku: 'sardino-blanco-75cl-bottle', label: 'Flaske — 75 cl' },
    { sku: 'sardino-blanco-5l-bag-in-box', label: 'Bag-in-Box — 5 L' },
  ],
  'sardino-combo': [{ sku: 'sardino-combo-2x75cl-pack', label: 'Pakke — 2 × 75 cl' }],
  'carmeleta-orange': [{ sku: 'carmeleta-orange-75cl-bottle', label: 'Flaske — 75 cl' }],
  'carmeleta-blanco': [{ sku: 'carmeleta-blanco-75cl-bottle', label: 'Flaske — 75 cl' }],
  'carmeleta-rosso': [{ sku: 'carmeleta-rosso-75cl-bottle', label: 'Flaske — 75 cl' }],
  'carmeleta-combo': [{ sku: 'carmeleta-combo-3x75cl-pack', label: 'Pakke — 3 × 75 cl' }],
  'mix-red': [{ sku: 'mix-red-3bottles-pack', label: 'Pakke — 3 flasker' }],
  'mix-white': [{ sku: 'mix-white-3bottles-pack', label: 'Pakke — 3 flasker' }],
  'mix-trio': [{ sku: 'mix-trio-3bottles-pack', label: 'Pakke — 3 flasker' }],
  'nytaars-saettet': [{ sku: 'nytaars-saettet-2x75cl-pack', label: 'Pakke — 2 × 75 cl' }],
  tabira: [{ sku: 'tabira-100cl-bottle', label: 'Flaske — 100 cl' }],
} satisfies Record<keyof typeof vermouths, Array<{ sku: string; label: string }>>

const pages = [
  { path: '/', text: 'ENDNU IKKE FAN AF VERMOUTH?' },
  { path: '/shop', text: 'VIL DU SMAGE FØR DU KØBER?' },
  { path: '/smagninger', text: 'Vermouth Smagning' },
  { path: '/inspiration', text: 'DRINKS OPSKRIFTER' },
  { path: '/forhandlere', text: 'FYSISKE FORHANDLERE' },
  { path: '/om-os', text: 'VENNERNE SOM' },
  { path: '/kurv', text: 'Kontaktinformation' },
  { path: '/handelsbetingelser', text: 'Handelsbetingelser' },
  { path: '/ordrer/fortryd', text: 'Fortryd køb' },
  { path: '/fortrolighedspolitik', text: 'Fortrolighedspolitik' },
  { path: '/betaling/fejl', text: 'Vi kunne ikke gennemføre betalingen.' },
]

test.describe('site pages', () => {
  for (const { path, text } of pages) {
    test(`${path} renders expected content`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'domcontentloaded' })

      await expect(page.locator('header img[alt="Vermouth.nu"]')).toBeVisible()
      await expect(page.locator('main')).toContainText(text)
      await expect(page.locator('footer')).toContainText('info@vermouth.nu')
    })
  }

  test('shop renders every eligible variant as its own grid link', async ({ page }) => {
    await page.goto('/shop', { waitUntil: 'domcontentloaded' })

    for (const [handle, variants] of Object.entries(catalogVariants)) {
      for (const { sku } of variants) {
        const variantCard = page.locator(
          `main a[href="/shop/${handle}?variant=${encodeURIComponent(sku)}"]`,
        )

        await expect(variantCard.first()).toBeVisible()
      }
    }

    const sardinoBoxCard = page
      .locator('main a[href="/shop/sardino-rojo?variant=sardino-rojo-5l-bag-in-box"]')
      .first()
    await expect(sardinoBoxCard.getByText('Bag-in-Box · 5 L · 15%', { exact: true })).toBeVisible()
    await expect(
      sardinoBoxCard.getByRole('img', { name: 'Sardino Rojo – Bag-in-Box, 5 L' }),
    ).toBeVisible()
    await expect(sardinoBoxCard).toContainText(/DKK\s*649[.,]00/)
  })
})

test.describe('cancellation request flow', () => {
  test.beforeEach(async ({ page }) => {
    await mockCancellationRequestAction(page)
  })

  test('customer can submit a cancellation request from the footer dialog', async ({ page }) => {
    // Allow client initialization to settle before clicking the progressive-enhancement link.
    await page.goto('/', { waitUntil: 'networkidle' })

    await page.locator('footer').getByRole('link', { name: 'Fortryd køb her' }).click()

    const dialog = page.getByRole('dialog', { name: 'Fortryd køb' })
    await expect(dialog).toBeVisible()

    await dialog.getByRole('textbox', { name: 'Navn' }).fill('Karla Kunde')
    await dialog.getByRole('textbox', { name: 'E-mailadresse' }).fill('kunde@example.com')
    await dialog.getByRole('textbox', { name: 'Ordrenummer' }).fill('1001')
    await dialog.getByRole('textbox', { name: 'Besked' }).fill('Jeg vil fortryde købet.')
    await dialog.getByRole('button', { name: 'Bekræft fortrydelse' }).click()

    await expect(dialog.getByTestId('cancellation-request-success')).toContainText(
      'Din fortrydelse er modtaget.',
    )
  })

  test('customer can submit a cancellation request from the fallback page', async ({ page }) => {
    await page.goto('/ordrer/fortryd?email=kunde@example.com&orderReference=1001', {
      waitUntil: 'domcontentloaded',
    })

    await expect(page.getByRole('heading', { name: 'Fortryd køb' })).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'E-mailadresse' })).toHaveValue(
      'kunde@example.com',
    )
    await expect(page.getByRole('textbox', { name: 'Ordrenummer' })).toHaveValue('1001')

    await page.getByRole('textbox', { name: 'Navn' }).fill('Karla Kunde')
    await page.getByRole('button', { name: 'Bekræft fortrydelse' }).click()

    await expect(page.getByTestId('cancellation-request-success')).toContainText(
      'Din fortrydelse er modtaget.',
    )
  })
})

test.describe('product detail pages', () => {
  test('shows all award sources, including combined medals and scores, once', async ({ page }) => {
    await page.goto('/shop/forzudo-rojo')
    const stack = page.getByRole('navigation', { name: 'Udmærkelser' })
    const results = page.locator('#award-results')
    await expect(stack.getByRole('link')).toHaveCount(4)
    await expect(stack.getByText('92', { exact: true })).toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0)',
    )
    await expect(results.getByRole('group')).toHaveCount(4)
    expect(
      await stack
        .locator('img')
        .evaluateAll((icons) => icons.map((icon) => icon.getAttribute('src'))),
    ).toEqual([
      '/awards/spirits-selection-2017-grand-gold.png',
      '/awards/iwsc-2018-silver-outstanding.svg',
      '/awards/london-bronze-2022.svg',
      '/awards/points.svg',
    ])
    await expect(results.locator('h3')).toHaveText([
      'Grand Gold',
      'Sølv',
      'Bronze · 70 point',
      /92 point.*Fremragende/,
    ])
    await expect(results.getByRole('group')).toContainText(['2017', '2018', '2022', '2018'])
    await expect(results.getByText('Silver Outstanding')).toBeVisible()
    const iwsc = stack.locator('img').nth(1)
    const opacity = await iwsc.evaluate(async (image: HTMLImageElement) => {
      await image.decode()
      const context = document.createElement('canvas').getContext('2d')!
      context.drawImage(image, 0, 0, 100, 100)
      const alpha = (x: number, y: number) => context.getImageData(x, y, 1, 1).data[3]
      return { corner: alpha(15, 5), medal: alpha(50, 45), ribbon: alpha(50, 90) }
    })
    expect(opacity).toEqual({ corner: 0, medal: 255, ribbon: 255 })
    await expect(results.getByRole('link', { name: /Spirits Selection/ })).toHaveAttribute(
      'href',
      'https://results.spiritsselection.com/en/results/2017/112492-vermouth-forzudo',
    )
    await expect(results.getByRole('link', { name: 'London Spirits Competition' })).toHaveAttribute(
      'href',
      'https://londonspiritscompetition.com/en/winner-brands/spirits/2022/forzudo-food-drinks-s-l--2620/vermouth-forzudo-rojo-4906.htm',
    )
    await stack.getByRole('link', { name: /92 point/ }).click()
    await expect(results.getByRole('heading', { name: /92 point/ })).toBeInViewport()
    await expect(results.locator('[aria-current=true]')).toHaveAccessibleName('Vis Guía Peñín')
    const header = (await page.locator('header').boundingBox())!
    expect(Math.round((await results.boundingBox())!.y)).toBeGreaterThanOrEqual(
      header.y + header.height,
    )
    const score = results.getByRole('button', { name: 'Vis Guía Peñín' })
    await expect(results.getByRole('button', { name: /^Vis / })).toHaveCount(4)
    await expect(score.locator('img')).toHaveAttribute('src', '/awards/points-on-blue.svg')
    await expect(results.locator('#award-result-3 img')).toHaveAttribute(
      'src',
      '/awards/points-on-blue.svg',
    )
    const gold = results.getByRole('button', { name: /Vis Spirits Selection/ })
    await gold.click()
    await expect(results.getByRole('heading', { name: /Grand Gold/ })).toBeInViewport()
    await expect(gold).toHaveAttribute('aria-current', 'true')
    await score.focus()
    await score.press('Enter')
    await expect(results.getByRole('heading', { name: /92 point/ })).toBeInViewport()
    await expect(score).toHaveAttribute('aria-current', 'true')
  })

  test('rotates visible awards and lets shoppers pause, select and resume', async ({ page }) => {
    await page.goto('/shop/forzudo-rojo', { waitUntil: 'networkidle' })
    const results = page.locator('#award-results')
    const status = results.getByRole('status')
    const progress = results.locator('[aria-current=true] .award-progress')
    const pause = results.getByRole('button', { name: 'Sæt automatisk visning på pause' })
    const play = results.getByRole('button', { name: 'Start automatisk visning' })
    await expect(pause).toBeVisible()
    await expect(progress).toHaveCSS('animation-duration', '5s')
    await expect(progress).toHaveCSS('animation-play-state', 'paused')
    await expect(status).toHaveText(/^1 af 4/)

    await results.scrollIntoViewIfNeeded()
    await expect(status).toHaveAttribute('aria-live', 'off')
    await expect(progress).toHaveCSS('animation-play-state', 'running')
    await results.hover()
    await expect(progress).toHaveCSS('animation-play-state', 'paused')
    await expect(status).toHaveAttribute('aria-live', 'polite')

    // Sample the paused CSS animation halfway through its five-second timeline.
    const fill = await progress.evaluate((bar) => {
      bar.getAnimations()[0].currentTime = 2_500
      return bar.getBoundingClientRect().width / bar.parentElement!.getBoundingClientRect().width
    })
    expect(fill).toBeCloseTo(0.5)
    await expect(status).toHaveText(/^1 af 4/)
    await page.mouse.move(8, 8)
    await expect(progress).toHaveCSS('animation-play-state', 'running')
    await expect(status).toHaveText(/^2 af 4/)

    await pause.click()
    await page.mouse.move(8, 8)
    await expect(play).toBeVisible()
    await expect(progress).toHaveCSS('animation-play-state', 'paused')
    await expect(status).toHaveText(/^2 af 4/)
    await results.getByRole('button', { name: 'Vis Guía Peñín' }).click()
    await expect(status).toHaveText(/^4 af 4/)
    await expect(progress).toHaveCSS('animation-play-state', 'paused')
    await play.click()
    await expect(status).toHaveAttribute('aria-live', 'off')
    await expect(progress).toHaveCSS('animation-play-state', 'running')
    await expect(status).toHaveText(/^1 af 4/, { timeout: 7_000 })

    await page.mouse.move(8, 8)
    await expect(status).toHaveAttribute('aria-live', 'off')
    await results.getByRole('link').first().focus()
    await expect(play).toBeVisible()
    await expect(progress).toHaveCSS('animation-play-state', 'paused')
    await expect(status).toHaveText(/^1 af 4/)
  })

  test('keeps award navigation manual with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/shop/forzudo-rojo#award-result-3', { waitUntil: 'networkidle' })
    const results = page.locator('#award-results')
    await expect(results.getByRole('button', { name: /automatisk visning/ })).toHaveCount(0)
    await expect(results.locator('.award-progress')).toHaveCSS('animation-name', 'none')
    await expect(results.getByRole('status')).toHaveText(/^4 af 4/)
    await results.getByRole('button', { name: /Vis Spirits Selection/ }).click()
    await expect(results.getByRole('status')).toHaveText(/^1 af 4/)
  })

  test('the medal stack sticks below the header only within the bottle image', async ({ page }) => {
    await page.goto('/shop/forzudo-rojo')
    // The title marquee fills on mount. Before then, hydration can replace the panel mid-scroll.
    await expect(page.locator('main .marquee-content').first()).toHaveText(/\S/)
    const panel = page.locator('#award-bottle')
    const stack = panel.getByRole('navigation', { name: 'Udmærkelser' })
    await expect(stack).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    for (const width of [390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await panel.evaluate((node) => node.scrollIntoView({ block: 'start', behavior: 'instant' }))
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await page.evaluate(() => window.scrollBy({ top: 60, behavior: 'instant' }))
      await expect(async () => {
        const [badges, bottle, header] = await Promise.all([
          stack.boundingBox(),
          panel.boundingBox(),
          page.locator('header').boundingBox(),
        ])
        if (!badges || !bottle || !header)
          throw new Error(`Product layout incomplete at ${width}px`)
        const headerBottom = header.y + header.height
        expect(bottle.y).toBeLessThan(headerBottom)
        expect(badges.y).toBeGreaterThanOrEqual(headerBottom)
        expect(badges.y + badges.height).toBeLessThanOrEqual(bottle.y + bottle.height)
        const middle = bottle.x + bottle.width / 2
        if (width < 1280) expect(badges.x + badges.width).toBeLessThan(middle)
        else expect(badges.x).toBeGreaterThan(middle)
      }).toPass({ timeout: 3000 })
      await panel.evaluate((node) =>
        window.scrollBy({ top: node.getBoundingClientRect().bottom, behavior: 'instant' }),
      )
      await expect(stack).not.toBeInViewport()
    }
  })

  test('links Tabira’s silver medal to Meoriga’s CINVE award announcement', async ({ page }) => {
    await page.goto('/shop/tabira')
    const issuer = page.getByRole('link', { name: 'CINVE', exact: true })
    await expect(issuer).toHaveAttribute(
      'href',
      'https://www.meoriga.com/3-premios-cinve-2019-para-vermut-esencia-tabira-esencia-27-semidulce-y-esencia-33-rosado-prieto-picudo/',
    )
    await expect(issuer).not.toHaveAttribute('target')
  })

  test('keeps customer stars separate from professional awards', async ({ page }) => {
    const results = page.locator('#award-results')
    await page.goto('/shop/sardino-blanco')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sardino Blanco')
    await expect(results).toHaveCount(0)
    await page.goto('/shop/carmeleta-blanco')
    await expect(results.getByRole('group')).toHaveCount(2)
    await expect(results.getByRole('link').first()).toHaveAccessibleName(
      'Vermuts & Blues de Montserrat',
    )
    await expect(results.locator('h3')).toHaveText(['Præmie', /91 point.*Fremragende/])
    await expect(results.getByRole('group')).toContainText(['2023', '2020'])
    await expect(results.getByRole('link', { name: 'Guía Peñín' })).toHaveAttribute(
      'href',
      'https://guiapenin.wine/guide/vermouth/carmeleta_bianco_b/es',
    )
  })

  test('keeps the flavour sliders compact between the photos on tablets', async ({ page }) => {
    await page.goto('/shop/forzudo-rojo')
    const panel = page.getByRole('listitem').filter({ has: page.getByText('Tør', { exact: true }) })
    await expect(panel.getByText('Krydret', { exact: true })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    for (const width of [768, 900, 1023, 1024, 1180]) {
      await page.setViewportSize({ width, height: 1100 })
      const gaps = await panel.evaluate((node) => {
        const box = node.getBoundingClientRect()
        const labels = Array.from(node.querySelectorAll('span'), (label) =>
          label.getBoundingClientRect(),
        )
        return {
          above: labels[0].top - box.top,
          below: box.bottom - labels[labels.length - 1].bottom,
          inside: labels.every((label) => label.left >= box.left && label.right <= box.right),
        }
      })
      expect(gaps.inside, `all labels fit at ${width}px`).toBe(true)
      expect(Math.max(gaps.above, gaps.below)).toBeLessThan(100)
    }
  })

  test('Nytårs Sættet keeps an empty square between photos only on desktop', async ({ page }) => {
    await page.goto('/shop/nytaars-saettet')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nytårs Sættet')
    await expect(page.locator('main section').first()).toContainText(
      'Pakke · 2 × 75 cl · 18% / 15%',
    )
    const [first, second] = vermouths['nytaars-saettet'].extraImages
    const squares = page
      .getByRole('list')
      .filter({ has: page.getByRole('img', { name: first.altText }) })
      .getByRole('listitem')
    await expect(squares.first().getByRole('img', { name: first.altText })).toBeVisible()
    await expect(squares.nth(1)).toBeVisible()
    await expect(squares.nth(1)).toBeEmpty()
    await expect(squares.nth(2).getByRole('img', { name: second.altText })).toBeVisible()

    await page.setViewportSize({ width: 390, height: 844 })
    await expect(squares).toHaveCount(2)
    await expect(squares.last().getByRole('img', { name: second.altText })).toBeVisible()
  })

  test('opens 7 Artemisiæ from Shop and shows the tasting profile and photos', async ({ page }) => {
    const productPath = '/shop/7-artemisiae?variant=7-artemisiae-75cl-bottle'
    await page.goto('/shop')
    await page.locator(`main a[href="${productPath}"]`).click()
    await expect(page).toHaveURL(productPath)
    await expect(page.locator('#award-results').getByRole('button')).toHaveCount(0)
    const medal = '/awards/world-vermouth-awards-2025-silver.webp'
    await expect(page.locator('#award-bottle nav img')).toHaveAttribute('src', medal)
    await expect(page.locator('#award-results img')).toHaveAttribute('src', medal)
    await expect(
      page.getByRole('link', { name: 'World Vermouth Awards', exact: true }),
    ).toHaveAttribute(
      'href',
      'https://www.worldvermouthawards.com/winner-vermouth/silver-56940-world-vermouth-awards-2025',
    )

    for (const { altText } of vermouths['7-artemisiae'].extraImages) {
      await expect(page.getByRole('img', { name: altText })).toBeVisible()
    }
    await expect(page.getByText('Krydret', { exact: true })).toBeVisible()
  })

  for (const handle of Object.keys(vermouths) as Array<keyof typeof vermouths>) {
    const vermouth = vermouths[handle]

    test(`/shop/${handle} renders product details`, async ({ page }) => {
      await page.goto(`/shop/${handle}`, { waitUntil: 'domcontentloaded' })

      const productName = await page.locator('h1').innerText()

      await expect(page.locator('h1')).not.toBeEmpty()
      await expect(page.getByRole('img', { name: productName }).first()).toBeVisible()
      await expect(page.locator('main')).toContainText(vermouth.recommendation)
      await expect(page.getByRole('button', { name: 'LÆG I KURV' })).toBeVisible()
    })

    for (const { sku, label } of catalogVariants[handle]) {
      test(`/shop/${handle} adds ${label} to the cart`, async ({ page }) => {
        await page.goto(`/shop/${handle}?variant=${sku}`, {
          waitUntil: 'domcontentloaded',
        })

        await expect(page).toHaveURL(
          new RegExp(`/shop/${handle}\\?variant=${encodeURIComponent(sku)}$`),
        )
        await expect(page.locator('input[name="variant_id"]')).not.toHaveValue('')
        const productName = await page.getByRole('heading', { level: 1 }).innerText()
        const unitPrice = await page
          .getByTestId('quantity-total')
          .getByText(/\/stk\.$/)
          .innerText()

        const cartAction = page.waitForResponse(
          (response) =>
            response.request().method() === 'POST' &&
            response.url().includes('/kurv?/addOrUpdateItemQuantity'),
        )
        const cartNavigation = page.waitForURL((url) => url.pathname === '/kurv')
        await page.getByRole('button', { name: 'LÆG I KURV' }).click()
        const cartActionResponse = await cartAction
        expect(cartActionResponse.ok()).toBe(true)

        await cartNavigation
        const cartItem = page.locator('li.cart-item:visible').filter({
          has: page.getByText(productName, { exact: true }),
        })
        await expect(cartItem).toHaveCount(1)
        await expect(cartItem.getByText(label, { exact: true })).toBeVisible()
        const appliedPrice = cartItem
          .getByTestId('cart-unit-price')
          .getByRole('listitem')
          .filter({ hasNot: page.locator('s') })
        await expect(appliedPrice).toContainText(unitPrice)
      })
    }
  }

  test('narrow format cards put the price below the complete format name', async ({ page }) => {
    await page.goto('/shop/forzudo-rojo?variant=forzudo-rojo-100cl-bottle')
    const cards = page.getByRole('group', { name: 'Vælg format' }).getByRole('listitem')
    await expect(cards).toHaveCount(2)
    await page.evaluate(() => document.fonts.ready)

    for (const width of [390, 1024, 1110, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      const layouts = await cards.evaluateAll((items) =>
        items.map((item) => {
          const label = item.querySelector('label')!
          const [format, price] = label.querySelectorAll('p')
          return {
            fillsCard:
              label.offsetHeight === item.clientHeight && label.offsetWidth === item.clientWidth,
            singleLine: format.offsetHeight === parseFloat(getComputedStyle(format).lineHeight),
            pricePosition: price.offsetTop === format.offsetTop ? 'beside' : 'below',
          }
        }),
      )
      const expected = {
        fillsCard: true,
        singleLine: true,
        pricePosition: width === 390 || width === 1440 ? 'beside' : 'below',
      }
      expect(layouts, `format cards at ${width}px`).toEqual([expected, expected])
    }
  })

  test('normalizes the default SKU and switches all selected-variant context', async ({ page }) => {
    await page.route('**/store/products?handle=sardino-rojo**', async (route) => {
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          products: [sardinoRojoProduct],
        }),
      })
    })
    await page.route('**/api/products/*/reviews**', async (route) => {
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          reviews: [],
          average_rating: 0,
          review_count: 0,
          count: 0,
          limit: 2,
          offset: 0,
        }),
      })
    })

    await page.goto('/shop/sardino-rojo?variant=legacy-variant-id', {
      waitUntil: 'domcontentloaded',
    })

    await expect(page).toHaveURL(/\/shop\/sardino-rojo\?variant=sardino-rojo-75cl-bottle$/)
    await expect(page.locator('link[rel="canonical"]').first()).toHaveAttribute(
      'href',
      'https://www.vermouth.nu/shop/sardino-rojo',
    )
    const selector = page.getByRole('group', { name: 'Vælg format' })
    await expect(selector.getByText('Flaske · 75 cl')).toBeVisible()
    await expect(page.locator('input[name="variant_id"]')).toHaveValue('variant_test_sardino_rojo')

    const bibVariant = page.getByRole('radio', { name: /Bag-in-Box · 5 L/ })
    // Measure the scroll position after web fonts have settled the product layout.
    await page.evaluate(() => document.fonts.ready)
    await bibVariant.scrollIntoViewIfNeeded()
    await page.evaluate(() => window.scrollBy(0, -100))
    const scrollPosition = await page.evaluate(() => window.scrollY)
    expect(scrollPosition).toBeGreaterThan(0)

    await bibVariant.check()

    await expect(page).toHaveURL(/\/shop\/sardino-rojo\?variant=sardino-rojo-5l-bag-in-box$/)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scrollPosition)
    await expect(page.locator('input[name="variant_id"]')).toHaveValue(
      'variant_test_sardino_rojo_box',
    )
    await expect(
      page
        .locator('section.split-content')
        .getByRole('img', { name: 'Sardino Rojo – Bag-in-Box, 5 L' }),
    ).toBeVisible()
    const productCopy = page.locator('section.split-content > .copy')
    await expect(
      productCopy.getByText('Galicien, Nordvestkysten Spanien', { exact: true }),
    ).toBeVisible()
    const productIdentity = productCopy
      .locator(':scope > div')
      .filter({ has: page.getByRole('heading', { name: 'Sardino Rojo' }) })
    const headingAndMetadata = productIdentity.locator(':scope > p, :scope > h1')
    const variantDetails = headingAndMetadata.nth(0)
    await expect(variantDetails).toHaveText('Bag-in-Box · 5 L · 15%')
    await expect(variantDetails).toHaveClass(/\btext-sm\b/)
    await expect(variantDetails).not.toHaveClass(/\bfont-bold\b/)
    await expect(headingAndMetadata.nth(1)).toHaveText('Sardino Rojo')
    await expect(headingAndMetadata.nth(2)).toHaveText('Galicien, Nordvestkysten Spanien')
    await expect(page.locator('main')).toContainText(/DKK\s*649[.,]00/)

    await page.getByRole('link', { name: 'KØB ELLER SMAG HER' }).click()
    await expect(page).toHaveURL(/\/forhandlere$/)
    await page.goBack()

    await expect(page).toHaveURL(/\/shop\/sardino-rojo\?variant=sardino-rojo-5l-bag-in-box$/)
    await expect(page.locator('input[name="variant_id"]')).toHaveValue(
      'variant_test_sardino_rojo_box',
    )
    await expect(page.getByRole('radio', { name: /Bag-in-Box · 5 L/ })).toBeChecked()

    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('radio', { name: /Bag-in-Box · 5 L/ })).toBeChecked()
  })

  test('shows packaging and Size without a selector for one eligible variant', async ({ page }) => {
    await page.route('**/store/products?handle=sardino-rojo**', async (route) => {
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          products: [{ ...sardinoRojoProduct, variants: [sardinoRojoProduct.variants[0]] }],
        }),
      })
    })
    await page.route('**/api/products/*/reviews**', async (route) => {
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          reviews: [],
          average_rating: 0,
          review_count: 0,
          count: 0,
          limit: 2,
          offset: 0,
        }),
      })
    })

    await page.goto('/shop/sardino-rojo', { waitUntil: 'domcontentloaded' })

    await expect(page).toHaveURL(/\/shop\/sardino-rojo\?variant=sardino-rojo-75cl-bottle$/)
    await expect(page.getByText('Flaske · 75 cl · 15%', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('group', { name: 'Vælg format' })).toHaveCount(0)
  })

  test('product reviews load more through URL pagination', async ({ page }) => {
    const reviewRequests: Array<{ limit: string | null; offset: string | null }> = []

    await page.route('**/store/products?handle=sardino-rojo**', async (route) => {
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          products: [sardinoRojoProduct],
        }),
      })
    })

    await page.route('**/api/products/*/reviews**', async (route) => {
      const url = new URL(route.request().url())
      const limit = Number(url.searchParams.get('limit') ?? '2')
      const offset = Number(url.searchParams.get('offset') ?? '0')
      reviewRequests.push({
        limit: url.searchParams.get('limit'),
        offset: url.searchParams.get('offset'),
      })

      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          reviews: productReviews.slice(offset, offset + limit),
          average_rating: 4.5,
          review_count: productReviews.length,
          count: productReviews.length,
          limit,
          offset,
        }),
      })
    })

    await page.goto('/shop', { waitUntil: 'networkidle' })
    await page
      .locator('a[href="/shop/sardino-rojo?variant=sardino-rojo-75cl-bottle"]')
      .first()
      .click()

    await expect(page).toHaveURL(/\/shop\/sardino-rojo\?variant=sardino-rojo-75cl-bottle$/)
    await expect(page.locator('#product-review-list > li')).toHaveCount(2)
    const reviewsLink = page.getByRole('link', { name: '4 anmeldelser', exact: true })
    const rating = reviewsLink.getByRole('img', { name: /4[.,]5 ud af 5 stjerner/ })
    await expect(rating).toHaveText(/4[.,]5\/5/)
    await expect(rating.locator('img[src="/awards/star.svg"]')).toHaveCount(5)
    await expect(rating.locator('span')).toHaveCSS('mask-image', /90%/)
    await expect(reviewsLink).toHaveAccessibleDescription(/4[.,]5 ud af 5 stjerner/)
    await expect(reviewsLink).toHaveAttribute('href', '#product-reviews')
    await expect(page.getByRole('link', { name: 'Læs 4 anmeldelser' })).toHaveCount(0)
    await reviewsLink.click()
    await expect(page).toHaveURL(/#product-reviews$/)
    const average = page.locator('#product-reviews [aria-label$="ud af 5 stjerner"]').first()
    await expect(average).toHaveText(/4[.,]5\/5/)
    await expect(average).toBeInViewport()
    const header = (await page.locator('header').boundingBox())!
    expect((await average.boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height)
    await expect(page.getByRole('button', { name: 'VIS FLERE (2)' })).toBeVisible()
    expect(reviewRequests[0]).toEqual({ limit: '2', offset: '0' })

    await page.getByRole('button', { name: 'VIS FLERE (2)' }).click()

    await expect(page).toHaveURL(
      /\/shop\/sardino-rojo\?variant=sardino-rojo-75cl-bottle&reviews_limit=4&reviews_offset=0$/,
    )
    const reviews = page.locator('#product-review-list > li')
    await expect(reviews).toHaveCount(4)
    await expect(page.getByRole('button', { name: /VIS FLERE/ })).toBeHidden()
    expect(reviewRequests[1]).toEqual({ limit: '4', offset: '0' })

    await page.setViewportSize({ width: 320, height: 800 })
    await page.evaluate(() => document.fonts.ready)
    const section = page.locator('#product-reviews')
    expect(await section.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
    for (const [index, review] of productReviews.entries()) {
      const stars = reviews
        .nth(index)
        .getByRole('img', { name: `${review.rating} ud af 5 stjerner` })
      await expect(stars.locator('img[src="/awards/star.svg"]')).toHaveCount(5)
      await expect(stars.locator('span')).toHaveCSS(
        'mask-image',
        new RegExp(`${review.rating * 20}%`),
      )
    }
  })
})
