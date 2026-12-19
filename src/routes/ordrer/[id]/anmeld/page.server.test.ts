import { beforeEach, expect, it, vi } from 'vitest'
import { actions } from './+page.server'

const { retrieve, list } = vi.hoisted(() => ({ retrieve: vi.fn(), list: vi.fn() }))
vi.mock('$lib/medusa', () => ({ sdk: { store: { order: { retrieve }, product: { list } } } }))

const fetcher = vi.fn<typeof fetch>()
const combo = { id: 'pack-line', product_id: 'pack', product_handle: 'forzudo-combo', quantity: 2 }
const direct = { id: 'red-line', product_id: 'red', product_handle: 'forzudo-rojo', quantity: 3 }
const order = { id: 'order', display_id: 123, email: 'buyer@example.com', items: [combo, direct] }

beforeEach(() => {
  retrieve.mockReset().mockResolvedValue({ order })
  list.mockReset().mockResolvedValue({
    products: [
      { id: 'red', handle: 'forzudo-rojo', title: 'Forzudo Rojo' },
      { id: 'white', handle: 'forzudo-blanco', title: 'Forzudo Blanco' },
    ],
  })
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

it('accepts standalone products without a catalog lookup', async () => {
  retrieve.mockResolvedValue({ order: { ...order, items: [direct] } })
  expect(await submit('red', 'red-line')).toMatchObject({ success: true })
  expect(list).not.toHaveBeenCalled()
})

it.each(['white', 'red'])(
  'rejects an unverified package line for %s during an outage',
  async (id) => {
    list.mockRejectedValue(new Error('Catalog unavailable'))
    expect(await submit(id, 'pack-line')).toMatchObject({ status: 503 })
    expect(fetcher).not.toHaveBeenCalled()
  },
)

it('keeps a standalone line reviewable in a mixed order during a catalog outage', async () => {
  list.mockRejectedValue(new Error('Catalog unavailable'))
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
