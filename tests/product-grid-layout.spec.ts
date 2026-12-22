import { expect, test } from './fixtures'

test('cards show all professional awards without changing variant navigation', async ({ page }) => {
  await page.goto('/shop')
  const cards = page.locator('li.grid-item')
  const links = cards.locator('a[interestfor]')
  const ids = await links.evaluateAll((items) =>
    items.map((item) => item.getAttribute('interestfor')),
  )
  expect(new Set(ids).size).toBe(ids.length)
  await expect(cards.locator('a a')).toHaveCount(0)
  const awards = (handle: string) =>
    cards.filter({ has: page.locator(`a[href^="/shop/${handle}?"]`) }).getByRole('list', {
      name: 'Udmærkelser og vurderinger',
    })
  const rojo = awards('forzudo-rojo')
  await expect(rojo).toHaveCount(2)
  for (const list of await rojo.all()) {
    await expect(list.locator('a[rel~="external"]')).toHaveCount(4)
    await expect(list.locator('.points')).toHaveText('92')
    await expect(list.locator('.points')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    const icons = list.getByRole('img')
    await expect(icons.nth(0)).toHaveAccessibleName('Grand Gold – Bruxelles')
    await expect(icons.nth(1)).toHaveAccessibleName('Sølv – IWSC')
    await expect(icons.nth(2)).toHaveAccessibleName('Bronze – LSC')
    await expect(icons.nth(3)).toHaveAccessibleName('92 point – Guía Peñín')
    await expect(icons.nth(0)).toHaveAttribute(
      'src',
      '/awards/spirits-selection-2017-grand-gold.png',
    )
    await expect(icons.nth(1)).toHaveAttribute('src', '/awards/iwsc-2018-silver-outstanding.svg')
  }
  const blanco = awards('forzudo-blanco').first()
  await expect(blanco.locator('a[rel~="external"]')).toHaveCount(3)
  await expect(blanco.locator('.points')).toHaveText('91')
  await expect(awards('sardino-rojo').first().locator('.points')).toHaveText('90')
  await expect(blanco.getByRole('img', { name: 'Guld – Bruxelles' })).toHaveAttribute(
    'src',
    '/awards/spirits-selection-2020-gold.png',
  )
  await expect(blanco.getByRole('img', { name: 'Bronze – LSC' })).toHaveAttribute(
    'src',
    '/awards/london-bronze-2022.svg',
  )
  await expect(blanco.getByRole('img', { name: '91 point – Guía Peñín' })).toHaveAttribute(
    'src',
    '/awards/points.svg',
  )
  await expect(awards('tabira').getByRole('img', { name: 'Sølv – CINVE' })).toHaveAttribute(
    'src',
    '/awards/cinve-2019-silver.png',
  )
  await expect(
    awards('7-artemisiae').getByRole('img', { name: 'Sølv – World Vermouth Awards' }),
  ).toHaveAttribute('src', '/awards/world-vermouth-awards-2025-silver.webp')
  await expect(
    awards('carmeleta-blanco').getByRole('img', { name: 'Præmie – Montserrat' }),
  ).toBeVisible()
  await expect(awards('carmeleta-blanco').locator('.points')).toHaveText('91')
  await expect(awards('carmeleta-rosso').locator('.points')).toHaveText('91')
  await expect(awards('carmeleta-orange').locator('.points')).toHaveText('90')
  await cards.locator('[href$="variant=forzudo-rojo-3l-bag-in-box"]').click()
  await expect(page).toHaveURL('/shop/forzudo-rojo?variant=forzudo-rojo-3l-bag-in-box')
})

test('Tabira links to Meoriga’s CINVE award announcement from the grid', async ({ page }) => {
  const source =
    'https://www.meoriga.com/3-premios-cinve-2019-para-vermut-esencia-tabira-esencia-27-semidulce-y-esencia-33-rosado-prieto-picudo/'
  await page.goto('/shop')
  const badge = page.getByRole('link', { name: /Sølv – CINVE/ })
  await expect(badge).toHaveAttribute('href', source)
  await expect(badge).toHaveAttribute('target', '_blank')
})

test('hovering a grid award shows its details and keeps the product visible', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.goto('/shop')
  const card = page.locator('li.grid-item:has(> a[href^="/shop/forzudo-blanco?"])').first()
  const icons = card.locator('.awards a')
  const tooltip = page.getByRole('tooltip')
  await expect(icons.nth(1)).toHaveAccessibleName(/Bronze – LSC/)
  await expect(card.getByRole('list')).not.toContainText(/Bronze|LSC|London Spirits Competition/, {
    useInnerText: true,
  })
  await expect(tooltip).toHaveCount(0)
  await icons.nth(1).hover()
  await expect(tooltip).toContainText('Bronze · 75 point · 2022')
  await expect(tooltip).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(tooltip.locator('img')).toHaveAttribute('src', '/awards/london-bronze-2022.svg')
  await expect(card.getByRole('list')).toHaveCSS('opacity', '1')
  await expect(card.locator('.overlay')).toHaveCSS('opacity', '0')
  await expect(card.locator('img').first()).toHaveCSS('filter', 'blur(0px)')
  await expect(tooltip).toContainText('London Spirits Competition')
  await expect(tooltip.getByRole('link')).toHaveCount(0)
  const london = icons.nth(1)
  await expect(london).toHaveAttribute(
    'href',
    'https://londonspiritscompetition.com/en/winner-brands/spirits/2022/forzudo-food-drinks-s-l--2620/vermouth-forzudo-blanco-4907.htm',
  )
  await tooltip.hover()
  await expect(tooltip).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(tooltip).toHaveCount(0)

  await icons.nth(2).hover()
  await expect(tooltip).toContainText('91 point · 2018')
  await expect(tooltip.getByText('91', { exact: true })).toBeVisible()
  await expect(icons.nth(2)).toHaveAttribute(
    'href',
    'https://guiapenin.wine/guide/vermouth/forzudo_blanco_b/es',
  )
  await expect(tooltip).toContainText('I kategorien “Fremragende”')
  await card.hover()
  await expect(tooltip).toHaveCount(0)
  await expect(card.locator('.overlay')).toHaveCSS('opacity', '1')
})

test('grid stars use Vermouth.nu reviews and link to each selected size', async ({ page }) => {
  const reviewLimit = 20
  await page.goto(
    `/shop/sardino-rojo?variant=sardino-rojo-75cl-bottle&reviews_limit=${reviewLimit}`,
  )
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sardino Rojo')
  const [count] = await page
    .locator('a[href="#product-reviews"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('aria-label')))
  const [score] = await page
    .locator('#product-reviews [aria-label$="ud af 5 stjerner"]')
    .allInnerTexts()
  // Calculate the expected digit from individual ratings when all reviews fit on one page.
  const reviewCount = count ? Number.parseInt(count, 10) : 0
  let expectedStar: string | RegExp = /^[1-5]$/
  if (reviewCount > 0 && reviewCount <= reviewLimit) {
    const ratings = await page
      .locator('#product-review-list [role="img"]')
      .evaluateAll((stars) =>
        stars.map((star) => Number.parseInt(star.getAttribute('aria-label')!, 10)),
      )
    expect(ratings).toHaveLength(reviewCount)
    const average = ratings.reduce((sum, value) => sum + value, 0) / reviewCount
    expectedStar = String(Math.round(average))
  }
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/reviews?')) requests.push(request.url())
  })
  await page.goto('/shop')
  const cards = page.locator('li.grid-item:has(> a[href^="/shop/sardino-rojo?"])')
  await expect(cards).toHaveCount(2)
  const panel = page.getByRole('tooltip')
  for (const card of await cards.all()) {
    await card.scrollIntoViewIfNeeded()
    if (!count) {
      await expect(card.locator('img[src$="star.svg"]')).toHaveCount(0)
      continue
    }
    const star = card.getByRole('img', { name: `${score} – ${count} på Vermouth.nu` })
    await expect(star).toHaveAttribute('src', '/awards/star.svg')
    const rating = card.locator('img[src$="star.svg"] + strong')
    await expect(rating).toBeVisible()
    await expect(rating).toHaveText(expectedStar)
    await expect(rating).toHaveAttribute('aria-hidden', 'true')
    const points = card.locator('a > img[src$="points.svg"]')
    const fontSize = await card
      .locator('.points')
      .evaluate((node) => getComputedStyle(node).fontSize)
    await expect(rating).toHaveCSS('font-size', fontSize)
    expect((await star.boundingBox())!.width).toBeGreaterThan((await points.boundingBox())!.width)
    await expect(card.getByRole('listitem')).toHaveCount(2)
    await star.hover()
    await expect(panel.locator('strong')).toHaveText(score)
    const reviews = card.getByRole('link', {
      name: `${score} – ${count} på Vermouth.nu`,
      exact: true,
    })
    await expect(reviews).toHaveAttribute(
      'href',
      `${await card.locator(':scope > a').getAttribute('href')}#product-reviews`,
    )
    await expect(reviews).not.toHaveAttribute('target')
    await expect(reviews).not.toHaveAttribute('rel', /external/)
    await page.keyboard.press('Escape')
  }
  expect(requests).toEqual([])

  if (count) {
    const card = cards.last()
    const destination = `${await card.locator(':scope > a').getAttribute('href')}#product-reviews`
    await card.locator('a[href$="#product-reviews"]').click()
    await expect(page).toHaveURL(destination)
    await expect(page.locator('#product-reviews')).toBeInViewport()
  }
})

test('award previews fit their content and wrap within narrow cards', async ({ page }) => {
  await page.setViewportSize({ width: 1620, height: 900 })
  await page.goto('/shop')
  await page.evaluate(() => document.fonts.ready)
  const preview = page.getByRole('tooltip')
  const measure = async (name: string) => {
    const icon = page.getByRole('img', { name, exact: true }).first()
    await icon.hover()
    await expect(preview).toHaveAttribute(
      'id',
      (await icon.locator('..').getAttribute('interestfor'))!,
    )
    // Scrolling can move the anchor and its top-layer preview between frames.
    await expect
      .poll(() =>
        icon.evaluate((image) => {
          const badge = image.getBoundingClientRect()
          const panel = document.getElementById(image.closest('a')!.getAttribute('interestfor')!)!
          const arrow = panel.clientTop + parseFloat(getComputedStyle(panel, '::before').top)
          return Math.abs(panel.getBoundingClientRect().y + arrow - (badge.y + badge.height / 2))
        }),
      )
      .toBeLessThan(2)
    return (await preview.boundingBox())!
  }

  const short = await measure('90 point – Nicks')
  const long = await measure('Guld – Bruxelles')
  expect(short.width).toBeLessThan(long.width)
  await page.setViewportSize({ width: 1024, height: 900 })
  const wrapped = await measure('Guld – Bruxelles')
  expect(wrapped.width).toBeLessThan(long.width)
  expect(wrapped.height).toBeGreaterThan(long.height)
  expect(await preview.evaluate((panel) => panel.scrollWidth <= panel.clientWidth)).toBe(true)
  await measure('91 point – Guía Peñín')
})

test('the award source opens in a new tab without navigating the product card', async ({
  page,
  context,
}) => {
  const source =
    'https://results.spiritsselection.com/en/results/2020/146517-vermouth-forzudo-blanco'
  await context.route(source, (route) => route.fulfill({ body: 'Award source' }))
  await page.goto('/shop')
  const issuer = page.getByRole('link', { name: /Guld – Bruxelles/ }).first()
  await issuer.hover()
  const panel = page.getByRole('tooltip')
  await expect(panel.locator('strong')).toHaveText('Guld · 2020')
  await expect(panel.locator('img')).toHaveAttribute(
    'src',
    '/awards/spirits-selection-2020-gold.png',
  )
  await expect(panel).toContainText('Spirits Selection by Concours Mondial de Bruxelles')
  await expect(panel).toHaveAttribute('popover', 'hint')
  await expect(issuer).toHaveAttribute('href', source)
  await expect(issuer).toHaveAttribute('target', '_blank')
  await expect(issuer).toHaveAccessibleName(/åbner i en ny fane/)
  await expect(issuer).toHaveAttribute('rel', /noopener/)
  const opened = context.waitForEvent('page')
  await issuer.click()
  const tab = await opened
  await expect(tab).toHaveURL(source)
  await expect(page).toHaveURL('/shop')
  await tab.close()
})

test('keyboard focus previews each award and Escape keeps focus on its link', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 })
  await page.goto('/shop')
  const card = page.locator('li.grid-item:has(> a[href^="/shop/forzudo-rojo?"])').nth(1)
  const tooltip = page.getByRole('tooltip')
  await card.locator(':scope > a').focus()
  await expect(tooltip).toHaveCount(0)

  const results = [
    'Grand Gold · 2017',
    'Sølv · 2018',
    'Bronze · 70 point · 2022',
    '92 point · 2018',
  ]
  for (const [index, title] of results.entries()) {
    await page.keyboard.press('Tab')
    const link = card.locator('.awards a').nth(index)
    await expect(link).toBeFocused()
    await expect(tooltip.locator('strong')).toHaveText(title)
    const id = (await tooltip.getAttribute('id'))!
    await expect(link).toHaveAttribute('aria-describedby', id)
    await expect(link).toHaveAttribute('interestfor', id)
    await expect
      .poll(() =>
        card.evaluate((item) => {
          const panel = item.querySelector(':popover-open')!
          const price = item.querySelector('[data-testid="grid-price"]')!
          return panel.getBoundingClientRect().bottom < price.getBoundingClientRect().top
        }),
      )
      .toBe(true)
    await page.keyboard.press('Escape')
    await expect(tooltip).toHaveCount(0)
    await expect(link).toBeFocused()
  }
  await page.keyboard.press('Shift+Tab')
  await expect(tooltip.locator('strong')).toHaveText('Bronze · 70 point · 2022')
  await card.locator('.awards a').nth(2).blur()
  await expect(tooltip).toHaveCount(0)
})

test.describe('touch screens', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  test('touching an award opens its source and tapping the bottle opens the variant', async ({
    page,
    context,
  }) => {
    const source = 'https://iwsc.net/files/iwsc2018-spirits-tasting-booklet-final.pdf#page=6'
    await context.route('**/iwsc2018-spirits-tasting-booklet-final.pdf', (route) =>
      route.fulfill({ body: 'Award source' }),
    )
    await page.goto('/shop')
    const card = page.locator('li.grid-item:has(> a[href$="variant=forzudo-rojo-3l-bag-in-box"])')
    const opened = context.waitForEvent('page')
    await card.getByRole('link', { name: /Sølv – IWSC/ }).tap()
    const tab = await opened
    await expect(tab).toHaveURL(source)
    await tab.close()
    await expect(page).toHaveURL('/shop')
    await card.locator(':scope > a').tap()
    await expect(page).toHaveURL('/shop/forzudo-rojo?variant=forzudo-rojo-3l-bag-in-box')
    await expect(page.getByRole('tooltip')).toHaveCount(0)
  })
})

test('narrow cards make room for the buy button on hover', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.goto('/shop')
  const card = page.locator('li.grid-item:has(> a[href^="/shop/carmeleta-blanco?"])').first()
  const awards = card.getByRole('list', { name: 'Udmærkelser og vurderinger' })
  await expect(awards).toHaveCSS('opacity', '1')
  await card.hover()
  await expect(awards).toHaveCSS('opacity', '0')
  await page.mouse.move(0, 0)
  await expect(awards).toHaveCSS('opacity', '1')
})

for (const path of ['/', '/shop', '/shop/sardino-rojo']) {
  test(`${path} keeps product prices inside responsive cards`, async ({ page }) => {
    if (path === '/') {
      await page.goto('/shop')
      await page.route('**/store/products?**', (route) =>
        route.fulfill({
          json: {
            products: [
              {
                id: 'product-grid-layout',
                handle: 'sardino-rojo',
                title: 'Sardino Rojo',
                subtitle: 'Sømandens foretrukne',
                variants: [
                  {
                    id: 'layout-bottle',
                    sku: 'sardino-rojo-75cl-bottle',
                    variant_rank: 0,
                    title: 'Flaske',
                    options: [{ value: '75 cl', option: { title: 'Size' } }],
                    calculated_price: {
                      calculated_amount: 195,
                      original_amount: 250,
                      currency_code: 'dkk',
                      is_calculated_price_tax_inclusive: true,
                    },
                    prices: Array.from({ length: 8 }, (_, index) => ({
                      amount: index === 7 ? 180 : 180 - index * 10,
                      min_quantity: (index + 1) * 3,
                      currency_code: 'dkk',
                      rules_count: 0,
                    })),
                  },
                  {
                    id: 'layout-box',
                    sku: 'sardino-rojo-5l-bag-in-box',
                    variant_rank: 1,
                    title: 'Bag-in-Box',
                    options: [{ value: '5 L', option: { title: 'Size' } }],
                    calculated_price: {
                      calculated_amount: 800,
                      original_amount: 800,
                      currency_code: 'dkk',
                      is_calculated_price_tax_inclusive: true,
                    },
                    prices: [
                      { amount: 700, min_quantity: 3, currency_code: 'dkk', rules_count: 0 },
                    ],
                  },
                  ...[false, true].map((isSale, index) => ({
                    id: `layout-single-${index}`,
                    sku: `sardino-rojo-single-${index}`,
                    variant_rank: index + 2,
                    title: 'Flaske',
                    options: [{ value: '75 cl', option: { title: 'Size' } }],
                    calculated_price: {
                      calculated_amount: 95,
                      original_amount: isSale ? 120 : 95,
                      currency_code: 'dkk',
                      is_calculated_price_tax_inclusive: true,
                    },
                    prices: [],
                  })),
                ],
              },
            ],
          },
        }),
      )
      await page
        .locator('header a')
        .filter({ has: page.getByAltText('Vermouth.nu', { exact: true }) })
        .click()
    } else {
      await page.goto(path)
    }
    const cards = page.locator('li.grid-item').filter({ has: page.locator('a > h3') })
    await expect(cards.first()).toBeVisible()
    await expect(cards.first().getByTestId('grid-price')).toContainText(/kr|DKK/)
    if (path === '/') {
      await expect(cards).toHaveCount(4)
      const price = cards.first().getByTestId('grid-price')
      await expect(price).toContainText(/120[,.]00/)
      await expect(price.locator('s')).toContainText(/195[,.]00/)
      await expect(price).toContainText('Stykpris v/ 21 stk.')
      const boxPrice = cards.nth(1).getByTestId('grid-price')
      await expect(boxPrice).toContainText('Stykpris v/ 3 stk.')
      await expect(boxPrice).not.toContainText('flasker')
      const singlePrice = cards.nth(2).getByTestId('grid-price')
      await expect(singlePrice).toContainText(/95[,.]00/)
      await expect(singlePrice.locator('s')).toHaveCount(0)
      await expect(singlePrice).not.toContainText('Stykpris')
      const salePrice = cards.nth(3).getByTestId('grid-price')
      await expect(salePrice).toContainText(/95[,.]00/)
      await expect(salePrice.locator('s')).toContainText(/120[,.]00/)
      await expect(salePrice).not.toContainText('Stykpris')
    }
    await page.evaluate(() => document.fonts.ready)

    for (const width of [320, 390, 768, 1023, 1024, 1100, 1280, 1440, 1500, 1536, 1620, 1800]) {
      await page.setViewportSize({ width, height: 1000 })
      const getOverflow = () =>
        cards.evaluateAll((items) =>
          items.flatMap((card) => {
            const bounds = card.getBoundingClientRect()
            const details = card.querySelector('a > div:last-child')!
            const rect = details.getBoundingClientRect()
            const image = card.querySelector('img')!.getBoundingClientRect()
            const title = card.querySelector('h3')!.getBoundingClientRect()
            const origin = card.querySelector('a > p')!.getBoundingClientRect()
            const awards = card.querySelectorAll(':scope .awards a > img')
            const awardOverflow = Array.from(awards).some((item, index) => {
              const icon = item.getBoundingClientRect()
              const score = item.parentElement!.querySelector('strong')?.getBoundingClientRect()
              const overlaps = (box: DOMRect) =>
                icon.right > box.left && icon.top < box.bottom && icon.bottom > box.top
              return (
                (score &&
                  (Math.abs(score.x + score.width / 2 - (icon.x + icon.width / 2)) > 1 ||
                    Math.abs(score.y + score.height / 2 - (icon.y + icon.height / 2)) > 1)) ||
                (index === 0 && icon.top >= title.top) ||
                Math.abs(icon.x + icon.width / 2 - bounds.left - 30) > 1 ||
                icon.left < bounds.left ||
                icon.top < bounds.top ||
                icon.bottom > rect.top + 1 ||
                overlaps(title) ||
                overlaps(origin)
              )
            })
            return rect.bottom > bounds.bottom + 1 ||
              rect.right > bounds.right + 1 ||
              rect.left < bounds.left - 1 ||
              image.height <= 0 ||
              image.top < origin.bottom - 1 ||
              image.bottom > rect.top + 1 ||
              awardOverflow
              ? [
                  {
                    product: card.querySelector('h3')?.textContent,
                    awardOverflow,
                    overflow: rect.bottom - bounds.bottom,
                  },
                ]
              : []
          }),
        )
      await expect.poll(getOverflow, { message: `${path} at ${width}px` }).toEqual([])
      const uncenteredPairs = await cards.evaluateAll((items) =>
        items.flatMap((card) => {
          const price = card.querySelector('[data-testid="grid-price"]')
          if (!price || price.textContent?.includes('Stykpris')) return []
          const prices = [...price.children].map((child) => child.getBoundingClientRect())
          const bounds = card.getBoundingClientRect()
          const left = Math.min(...prices.map((price) => price.left))
          const right = Math.max(...prices.map((price) => price.right))
          return Math.abs((left + right - bounds.left - bounds.right) / 2) > 1
            ? [card.querySelector('h3')?.textContent]
            : []
        }),
      )
      expect(
        uncenteredPairs,
        `prices without a caption are centered together at ${width}px`,
      ).toEqual([])
      const bubbleOffsets = await cards.evaluateAll((items) =>
        items.flatMap((card) => {
          const bubble = card.querySelector('.discount-badge')?.parentElement
          if (!bubble) return []
          const bounds = bubble.getBoundingClientRect()
          const imageArea = bubble.parentElement!.getBoundingClientRect()
          return [
            [Math.round(imageArea.right - bounds.right), Math.round(bounds.top - imageArea.top)],
          ]
        }),
      )
      expect(
        new Set(bubbleOffsets.map((offset) => offset.join(','))).size,
        `sale and volume bubbles share a position at ${width}px`,
      ).toBeLessThanOrEqual(1)
    }
  })
}
