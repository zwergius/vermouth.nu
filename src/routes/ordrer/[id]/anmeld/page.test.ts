import { render } from 'svelte/server'
import { expect, it, vi } from 'vitest'
import Page from './+page.svelte'
import { actions, load } from './+page.server'
import type { PageProps, PageServerLoadEvent } from './$types'

const { retrieve } = vi.hoisted(() => ({ retrieve: vi.fn() }))
vi.mock('$lib/medusa', () => ({ sdk: { store: { order: { retrieve } } } }))

// Stock IDs and expected product handles are independent. Shared kits come first
// in the reverse relation; two variants of a product still mean one product.
const PRODUCTS: Record<string, string> = {
  r1: 'forzudo-rojo',
  w1: 'forzudo-blanco',
  r2: 'sardino-rojo',
  w2: 'sardino-blanco',
  orange: 'carmeleta-orange',
  rosso: 'carmeleta-rosso',
  blanco: 'carmeleta-blanco',
  red: 'tabira',
  white: '7-artemisiae',
}

function link(stock: string) {
  const handle = PRODUCTS[stock]
  const item = { inventory_item_id: stock }
  const variant = {
    product: { id: `id-${handle}`, handle, title: `Product ${handle}` },
    inventory_items: [item],
  }
  const otherKit = {
    product: { id: 'another-kit', handle: 'other', title: 'Another kit' },
    inventory_items: [item, { inventory_item_id: 'other' }],
  }
  return { ...item, inventory: { variants: [otherKit, variant, { ...variant }] } }
}

function pack(handle: string, stock: string[]) {
  return {
    id: `line-${handle}`,
    product_id: `id-${handle}`,
    product_handle: handle,
    product_title: 'Package',
    quantity: 2,
    variant: { product: { categories: [{ handle: 'packs' }] }, inventory_items: stock.map(link) },
  }
}

const direct = {
  id: 'direct',
  product_id: 'id-forzudo-rojo',
  product_handle: 'forzudo-rojo',
  product_title: 'Forzudo Rojo',
  quantity: 3,
}

async function renderOrder(items: unknown[]) {
  const order = { id: 'order', display_id: 123, email: 'buyer@example.com', items }
  retrieve.mockResolvedValueOnce({ order })
  const params = { id: order.id }
  const reviews = await load({ params } as PageServerLoadEvent)
  const data = { order, ...reviews } as unknown as PageProps['data']
  return render(Page, { props: { data, form: null, params } }).body
}

it.each([
  ['forzudo-combo', ['r1', 'w1'], ['forzudo-rojo', 'forzudo-blanco']],
  ['sardino-combo', ['r2', 'w2'], ['sardino-rojo', 'sardino-blanco']],
  [
    'carmeleta-combo',
    ['orange', 'rosso', 'blanco'],
    ['carmeleta-blanco', 'carmeleta-orange', 'carmeleta-rosso'],
  ],
  ['mix-red', ['r2', 'red', 'r1'], ['tabira', 'sardino-rojo', 'forzudo-rojo']],
  ['mix-white', ['w2', 'w1', 'blanco'], ['carmeleta-blanco', 'forzudo-blanco', 'sardino-blanco']],
  ['mix-trio', ['red', 'w1', 'orange'], ['tabira', 'carmeleta-orange', 'forzudo-blanco']],
  ['nytaars-saettet', ['white', 'orange'], ['7-artemisiae', 'carmeleta-orange']],
] as [string, string[], string[]][])(
  'shows exactly the individual products in %s',
  async (handle, stock, expected) => {
    const html = await renderOrder([pack(handle, stock)])
    const ids = [...html.matchAll(/name="product_id"[^>]*value="([^"]+)"/g)].map(
      (match) => match[1],
    )
    expect(ids.sort()).toEqual(expected.map((name) => `id-${name}`).sort())
    expect(html.match(/<form\b/g)).toHaveLength(expected.length)
    for (const name of expected) expect(html).toContain(`Product ${name}`)
    expect(html.match(new RegExp(`value="line-${handle}"`, 'g'))).toHaveLength(expected.length)
    expect(html).not.toContain('Package')
  },
)

function submit(productId: string, lineId: string) {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(Response.json({}))
  const body = new URLSearchParams({ product_id: productId, line_item_id: lineId, rating: '5' })
  const result = actions.submitReview({
    params: { id: 'order' },
    fetch: fetcher,
    request: new Request('https://example.com', { method: 'POST', body }),
  } as unknown as Parameters<typeof actions.submitReview>[0])
  return { result, fetcher }
}

it('verifies a rendered package pair and requests inventory in both lookups', async () => {
  const combo = pack('new-combo', ['r1', 'w1'])
  const items = [{ ...combo, variant: { inventory_items: combo.variant.inventory_items } }, direct]
  retrieve.mockClear()
  const html = await renderOrder(items)
  const [product, line] = renderedPair(html, 'id-forzudo-blanco')
  expect([product, line]).toEqual(['id-forzudo-blanco', 'line-new-combo'])
  retrieve.mockResolvedValue({ order: { id: 'order', email: 'buyer@example.com', items } })
  const { result, fetcher } = submit(product, line)
  expect(await result).toMatchObject({ success: true })
  const [url, options] = fetcher.mock.calls[0]
  expect(url).toBe('/api/products/id-forzudo-blanco/reviews')
  expect(JSON.parse(String(options?.body)).metadata.line_item_ids).toEqual(['line-new-combo'])

  expect(retrieve).toHaveBeenCalledTimes(2)
  for (const [, { fields }] of retrieve.mock.calls) {
    expect(fields.split(',')).toEqual(
      expect.arrayContaining([
        'items.variant.product.categories.handle',
        'items.variant.inventory_items.inventory_item_id',
        'items.variant.inventory_items.inventory.variants.product.id',
        'items.variant.inventory_items.inventory.variants.product.handle',
        'items.variant.inventory_items.inventory.variants.product.title',
        'items.variant.inventory_items.inventory.variants.product.categories.handle',
        'items.variant.inventory_items.inventory.variants.inventory_items.inventory_item_id',
      ]),
    )
  }
  const mismatch = submit(product, direct.id)
  expect(await mismatch.result).toMatchObject({ status: 403 })
  expect(mismatch.fetcher).not.toHaveBeenCalled()
})

function renderedPair(html: string, productId: string) {
  const form = html.split('</form>').find((section) => section.includes(`value="${productId}"`))
  return [
    form?.match(/name="product_id"[^>]*value="([^"]+)"/)?.[1] ?? '',
    form?.match(/name="line_item_id"[^>]*value="([^"]+)"/)?.[1] ?? '',
  ]
}

const retired = { ...direct, product_handle: 'retired', product_title: 'Original product' }
const sibling = {
  id: 'sibling',
  product_id: 'id-tabira',
  product_handle: 'tabira',
  product_title: 'Tabira',
}

it.each([
  ['sparse', 'new-combo'],
  ['sparse', null],
  ['reduced', 'new-combo'],
  ['reduced', null],
] as const)('skips unverified lines on %s reads (%s)', async (read, handle) => {
  const combo = pack('new-combo', ['r1', 'w1'])
  const item = { ...combo, product_handle: handle }
  const expanded = { ...item, variant: { inventory_items: combo.variant.inventory_items } }
  const full = await renderOrder([expanded, sibling])
  expect(full.match(/<form\b/g)).toHaveLength(3)
  for (const id of ['id-forzudo-rojo', 'id-forzudo-blanco']) {
    expect(renderedPair(full, id)).toEqual([id, item.id])
  }

  const items = [{ ...item, variant: null }, retired, sibling]
  retrieve.mockReset()
  if (read === 'reduced') retrieve.mockRejectedValueOnce(new Error('Expansion unavailable'))
  const html = await renderOrder(items)
  expect(html).toContain('Prøv igen senere')
  expect(html).not.toContain('Original product')
  expect(html).not.toContain('value="id-new-combo"')
  expect(html.match(/<form\b/g)).toHaveLength(1)

  function submitLine(product: string, line: string) {
    if (read === 'reduced') retrieve.mockRejectedValueOnce(new Error('Expansion unavailable'))
    retrieve.mockResolvedValueOnce({ order: { id: 'order', email: 'buyer@example.com', items } })
    return submit(product, line)
  }
  for (const source of [item, retired]) {
    const { result, fetcher } = submitLine(source.product_id, source.id)
    expect(await result).toMatchObject({ status: 503 })
    expect(fetcher).not.toHaveBeenCalled()
  }
  const [product, line] = renderedPair(html, sibling.product_id)
  expect([product, line]).toEqual(['id-tabira', 'sibling'])
  const { result, fetcher } = submitLine(product, line)
  expect(await result).toMatchObject({ success: true })
  const [url, options] = fetcher.mock.calls[0]
  expect(url).toBe('/api/products/id-tabira/reviews')
  expect(JSON.parse(String(options?.body)).metadata.line_item_ids).toEqual(['sibling'])

  if (read === 'reduced') {
    expect(retrieve).toHaveBeenCalledTimes(8)
    for (const [, { fields }] of retrieve.mock.calls.filter((_, i) => i % 2 === 1)) {
      expect(fields.split(',')).toContain('items.variant.inventory_items.inventory_item_id')
      expect(fields).not.toContain('inventory.variants')
    }
  }
})

it('submits the rendered direct source after package inventory becomes unavailable', async () => {
  const combo = pack('forzudo-combo', ['r1', 'w1'])
  const html = await renderOrder([combo, direct, pack('mix-red', ['r2', 'red', 'r1'])])
  expect(html.match(/<form\b/g)).toHaveLength(4)
  const [product, source] = renderedPair(html, 'id-forzudo-rojo')
  expect([product, source]).toEqual(['id-forzudo-rojo', 'direct'])
  retrieve.mockResolvedValueOnce({
    order: {
      id: 'order',
      email: 'buyer@example.com',
      items: [{ ...combo, variant: null }, direct],
    },
  })
  const { result, fetcher } = submit(product, source)
  expect(await result).toMatchObject({ success: true })
  const [url, options] = fetcher.mock.calls[0]
  expect(url).toBe('/api/products/id-forzudo-rojo/reviews')
  expect(JSON.parse(String(options?.body)).metadata.line_item_ids).toEqual(['direct'])
})

const whiteVariant = link('w1').inventory.variants[1]
const sparseWhite = { product: whiteVariant.product }

it.each([
  ['parent ID', [{ product: { id: 'id-new-combo' } }, whiteVariant]],
  ['known handle', [{ product: { id: 'kit', handle: 'mix-white' } }, whiteVariant]],
  ['package category', [{ product: { categories: [{ handle: 'packs' }] } }, whiteVariant]],
  [
    'multiple items',
    [{ inventory_items: [{ inventory_item_id: 'w1' }, { inventory_item_id: 'r2' }] }, whiteVariant],
  ],
  ['same product first', [sparseWhite, whiteVariant]],
  ['same product last', [whiteVariant, sparseWhite]],
] as const)('keeps a verified member beside a sparse variant (%s)', async (_, variants) => {
  const combo = pack('new-combo', ['r1', 'w1'])
  const [red, white] = combo.variant.inventory_items
  const items = [
    { ...combo, variant: { inventory_items: [red, { ...white, inventory: { variants } }] } },
  ]
  const html = await renderOrder(items)
  const [product, line] = renderedPair(html, 'id-forzudo-blanco')
  expect([product, line]).toEqual(['id-forzudo-blanco', combo.id])
  expect(html.match(/<form\b/g)).toHaveLength(2)
  expect(html).not.toContain('Prøv igen senere')

  retrieve.mockResolvedValue({ order: { id: 'order', email: 'buyer@example.com', items } })
  const rejected = submit(combo.product_id, combo.id)
  expect(await rejected.result).toMatchObject({ status: 403 })
  expect(rejected.fetcher).not.toHaveBeenCalled()
  const { result, fetcher } = submit(product, line)
  expect(await result).toMatchObject({ success: true })
  const [url, options] = fetcher.mock.calls[0]
  expect(url).toBe('/api/products/id-forzudo-blanco/reviews')
  expect(JSON.parse(String(options?.body)).metadata.line_item_ids).toEqual([combo.id])
})

it('shows verified products with a warning instead of substituting an incomplete package', async () => {
  const combo = pack('new-combo', ['w1', 'r1'])
  const html = await renderOrder([
    {
      ...combo,
      variant: { ...combo.variant, inventory_items: [link('w1'), { inventory_item_id: 'r1' }] },
    },
  ])
  expect(html).toContain('Product forzudo-blanco')
  expect(html).toContain('Prøv igen senere')
  expect(html).not.toContain('Package')
  expect(html.match(/<form\b/g)).toHaveLength(1)
})

it.each([retired.product_id, null])('uses only the verified source (%s)', async (productId) => {
  const combo = pack('forzudo-combo', ['r1', 'w1'])
  const items = [{ ...retired, product_id: productId }, combo]
  const html = await renderOrder(items)
  expect(html).toContain('Prøv igen senere')
  expect(html).not.toContain('Original product')
  expect(html.match(/<form\b/g)).toHaveLength(2)
  const [product, line] = renderedPair(html, retired.product_id)
  expect([product, line]).toEqual([retired.product_id, combo.id])

  retrieve.mockResolvedValue({ order: { id: 'order', email: 'buyer@example.com', items } })
  const rejected = submit(product, retired.id)
  expect(await rejected.result).toMatchObject({ status: 503 })
  expect(rejected.fetcher).not.toHaveBeenCalled()
  const { result, fetcher } = submit(product, line)
  expect(await result).toMatchObject({ success: true })
  const [url, options] = fetcher.mock.calls[0]
  expect(url).toBe('/api/products/id-forzudo-rojo/reviews')
  expect(JSON.parse(String(options?.body)).metadata.line_item_ids).toEqual([combo.id])
})

it('allows a retired standalone product once its single inventory link is available', async () => {
  const items = [{ ...retired, variant: { inventory_items: [{ inventory_item_id: 'r1' }] } }]
  const html = await renderOrder(items)
  expect(html).toContain('Original product')
  expect(html).not.toContain('Prøv igen senere')
  const [product, line] = renderedPair(html, retired.product_id)
  expect([product, line]).toEqual([retired.product_id, retired.id])
  retrieve.mockResolvedValueOnce({ order: { id: 'order', email: 'buyer@example.com', items } })
  const { result, fetcher } = submit(product, line)
  expect(await result).toMatchObject({ success: true })
  expect(fetcher.mock.calls[0][0]).toBe('/api/products/id-forzudo-rojo/reviews')
})
