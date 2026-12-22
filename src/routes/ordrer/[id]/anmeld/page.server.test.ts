import { FetchError } from '@medusajs/js-sdk'
import { beforeEach, expect, it, vi } from 'vitest'
import { actions } from './+page.server'

const { retrieve, list } = vi.hoisted(() => ({ retrieve: vi.fn(), list: vi.fn() }))
vi.mock('$lib/medusa', () => ({ sdk: { store: { order: { retrieve }, product: { list } } } }))

const fetcher = vi.fn<typeof fetch>()
const red = { id: 'red', handle: 'forzudo-rojo', title: 'Forzudo Rojo' }
const white = { id: 'white', handle: 'forzudo-blanco', title: 'Forzudo Blanco' }
const pack = { id: 'pack', handle: 'forzudo-combo', title: 'Forzudo Combo' }
const redStock = { inventory_item_id: 'red-stock' }
const whiteStock = { inventory_item_id: 'white-stock' }
const kit = { product: pack, inventory_items: [redStock, whiteStock] }
const redVariant = { product: red, inventory_items: [redStock] }
const whiteVariant = { product: white, inventory_items: [whiteStock] }
const combo = {
  id: 'pack-line',
  product_id: 'pack',
  product_handle: 'forzudo-combo',
  quantity: 2,
  variant: {
    inventory_items: [
      { ...redStock, inventory: { variants: [kit, redVariant] } },
      { ...whiteStock, inventory: { variants: [kit, whiteVariant] } },
    ],
  },
}
const direct = { id: 'red-line', product_id: 'red', product_handle: 'forzudo-rojo', quantity: 3 }
const order = { id: 'order', display_id: 123, email: 'buyer@example.com', items: [combo, direct] }

beforeEach(() => {
  retrieve.mockReset().mockResolvedValue({ order })
  list.mockReset()
  fetcher.mockReset().mockResolvedValue(Response.json({}))
})

function submit(productId: string, lineId: string) {
  const body = new URLSearchParams({ product_id: productId, line_item_id: lineId, rating: '5' })
  return actions.submitReview({
    params: { id: order.id },
    request: new Request('https://example.com', { method: 'POST', body }),
    fetch: fetcher,
  } as unknown as Parameters<typeof actions.submitReview>[0])
}

it('uses the ordered variant inventory rather than the package handle to authorize a product', async () => {
  const product = { id: 'tabira', handle: 'tabira', title: 'Tabira' }
  const stock = { inventory_item_id: 'tabira-stock' }
  const variant = { product, inventory_items: [stock] }
  const item = {
    ...combo,
    variant: {
      inventory_items: [
        { ...stock, inventory: { variants: [variant] } },
        { inventory_item_id: 'other' },
      ],
    },
  }
  retrieve.mockResolvedValue({ order: { ...order, items: [item] } })
  expect(await submit('tabira', 'pack-line')).toMatchObject({ success: true })
  expect(fetcher.mock.calls[0][0]).toBe('/api/products/tabira/reviews')
})

it('sends a packaged product for moderation with its order and all matching source lines', async () => {
  expect(await submit('red', 'pack-line')).toMatchObject({ success: true, productId: 'red' })
  const [url, options] = fetcher.mock.calls[0]
  expect(url).toBe('/api/products/red/reviews')
  expect(options?.method).toBe('POST')
  expect(JSON.parse(String(options?.body))).toEqual({
    rating: 5,
    reviewer_name: 'anonym',
    reviewer_email: order.email,
    metadata: {
      order_id: order.id,
      order_display_id: order.display_id,
      line_item_ids: ['pack-line', 'red-line'],
      product_handle: 'forzudo-rojo',
    },
  })
})

it('accepts a package-only product with just its source line', async () => {
  retrieve.mockResolvedValue({ order: { ...order, items: [combo] } })
  expect(await submit('white', 'pack-line')).toMatchObject({ success: true })
  const [url, options] = fetcher.mock.calls[0]
  expect(url).toBe('/api/products/white/reviews')
  expect(JSON.parse(String(options?.body)).metadata.line_item_ids).toEqual(['pack-line'])
})

it.each([
  ['ambiguous ownership', [whiteVariant, { ...whiteVariant, product: { ...white, id: 'other' } }]],
  ['wrong inventory item', [{ product: white, inventory_items: [redStock] }]],
  ['missing reverse links', [{ product: white }]],
  ['an incomplete alternative last', [whiteVariant, { product: red }]],
  ['an incomplete alternative first', [{ product: red }, whiteVariant]],
  ['an unidentified variant first', [{ inventory_items: [whiteStock] }, whiteVariant]],
  ['an unidentified variant last', [whiteVariant, { inventory_items: [whiteStock] }]],
  ['missing stock record', [{ product: white, inventory_items: [null] }]],
  ['only kits', [kit]],
  ['another package', [{ product: { ...pack, id: 'other' }, inventory_items: [whiteStock] }]],
  ['missing product handle', [{ ...whiteVariant, product: { ...white, handle: '' } }]],
  ['missing product title', [{ ...whiteVariant, product: { ...white, title: '' } }]],
] as const)('rejects a package match with %s without posting', async (_, variants) => {
  const link = { ...whiteStock, inventory: { variants } }
  const item = { ...combo, variant: { inventory_items: [combo.variant.inventory_items[0], link] } }
  retrieve.mockResolvedValue({ order: { ...order, items: [item] } })
  expect(await submit('white', 'pack-line')).toMatchObject({ status: 503 })
  expect(fetcher).not.toHaveBeenCalled()
})

it('accepts standalone products without a catalog lookup', async () => {
  retrieve.mockResolvedValue({ order: { ...order, items: [direct] } })
  expect(await submit('red', 'red-line')).toMatchObject({ success: true })
  expect(list).not.toHaveBeenCalled()
})

it('reports a retryable order service failure without exposing the SDK error', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    retrieve.mockRejectedValue(new Error(order.email))
    await expect(submit('red', 'red-line')).rejects.toMatchObject({ status: 503 })
    expect(log).toHaveBeenCalledWith('Review order retrieval failed')
    expect(JSON.stringify(log.mock.calls)).not.toContain(order.email)
    expect(fetcher).not.toHaveBeenCalled()
  } finally {
    log.mockRestore()
  }
})

it('does not retry a confirmed missing order with fewer fields', async () => {
  retrieve.mockRejectedValueOnce(new FetchError('Missing order', 'Not Found', 404))
  await expect(submit('red', 'red-line')).rejects.toMatchObject({ status: 404 })
  expect(retrieve).toHaveBeenCalledTimes(1)
  expect(fetcher).not.toHaveBeenCalled()
})

function simulateInventoryOutage() {
  retrieve
    .mockRejectedValueOnce(new Error('Inventory unavailable'))
    .mockResolvedValue({ order: { ...order, items: [{ ...combo, variant: null }, direct] } })
}

it.each(['white', 'red', 'pack'])(
  'rejects an unverified package line for %s during an inventory outage',
  async (id) => {
    simulateInventoryOutage()
    expect(await submit(id, 'pack-line')).toMatchObject({ status: 503 })
    expect(fetcher).not.toHaveBeenCalled()
  },
)

it('keeps a standalone line reviewable in a mixed order during an inventory outage', async () => {
  simulateInventoryOutage()
  expect(await submit('red', 'red-line')).toMatchObject({ success: true })
  const [url, options] = fetcher.mock.calls[0]
  expect(url).toBe('/api/products/red/reviews')
  expect(JSON.parse(String(options?.body)).metadata.line_item_ids).toEqual(['red-line'])
})

it.each([
  ['pack', 'pack-line'],
  ['unrelated', 'pack-line'],
  ['white', 'red-line'],
  ['red', 'another-order-line'],
  ['white', ''],
])('rejects product %s with line %s before posting a review', async (productId, lineId) => {
  expect(await submit(productId, lineId)).toMatchObject({ status: 403 })
  expect(fetcher).not.toHaveBeenCalled()
})
