import { FetchError } from '@medusajs/js-sdk'
import { beforeEach, expect, it, vi } from 'vitest'
import { actions, load } from './+page.server'
import type { PageServerLoadEvent } from './$types'

const { retrieve } = vi.hoisted(() => ({ retrieve: vi.fn() }))
vi.mock('$lib/medusa', () => ({ sdk: { store: { order: { retrieve } } } }))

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
  product_id: pack.id,
  product_handle: pack.handle,
  quantity: 2,
  variant: {
    inventory_items: [
      { ...redStock, inventory: { variants: [kit, redVariant] } },
      { ...whiteStock, inventory: { variants: [kit, whiteVariant] } },
    ],
  },
}
const direct = {
  id: 'red-line',
  product_id: red.id,
  product_handle: red.handle,
  variant: redVariant,
}
const order = { id: 'order', display_id: 123, email: 'buyer@example.com', items: [combo, direct] }

beforeEach(() => {
  retrieve.mockReset().mockResolvedValue({ order })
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

it('never targets the package product through another variant of that product', async () => {
  const single = { product: pack, inventory_items: [whiteStock] }
  const link = { ...whiteStock, inventory: { variants: [kit, single] } }
  const variant = { inventory_items: [combo.variant.inventory_items[0], link] }
  retrieve.mockResolvedValue({ order: { ...order, items: [{ ...combo, variant }] } })
  expect(await submit('pack', 'pack-line')).toMatchObject({ status: 403 })
  expect(fetcher).not.toHaveBeenCalled()
})

it('does not guess between two individual products using the same stock', async () => {
  const other = { ...whiteVariant, product: { ...white, id: 'other', handle: 'other' } }
  const link = { ...whiteStock, inventory: { variants: [whiteVariant, other] } }
  const variant = { inventory_items: [combo.variant.inventory_items[0], link] }
  retrieve.mockResolvedValue({ order: { ...order, items: [{ ...combo, variant }] } })
  expect(await submit('white', 'pack-line')).toMatchObject({ status: 403 })
  expect(fetcher).not.toHaveBeenCalled()
})

it('rejects a variant without stock links but accepts the same product from a package', async () => {
  const items = [{ ...direct, variant: { inventory_items: [] } }, combo]
  retrieve.mockResolvedValue({ order: { ...order, items } })
  expect(await submit('red', 'red-line')).toMatchObject({ status: 403 })
  expect(fetcher).not.toHaveBeenCalled()
  expect(await submit('red', 'pack-line')).toMatchObject({ success: true })
})

it('reports a retryable order service failure without exposing the SDK error', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    retrieve.mockRejectedValue(new Error(order.email))
    await expect(load({ params: { id: order.id } } as PageServerLoadEvent)).rejects.toMatchObject({
      status: 503,
    })
    expect(retrieve).toHaveBeenCalledTimes(1)
    retrieve.mockClear()
    await expect(submit('red', 'red-line')).rejects.toMatchObject({ status: 503 })
    expect(retrieve).toHaveBeenCalledTimes(1)
    expect(log).toHaveBeenCalledWith('Review order retrieval failed')
    expect(JSON.stringify(log.mock.calls)).not.toContain(order.email)
    expect(fetcher).not.toHaveBeenCalled()
  } finally {
    log.mockRestore()
  }
})

it('reports a confirmed missing order without retrying', async () => {
  retrieve.mockRejectedValueOnce(new FetchError('Missing order', 'Not Found', 404))
  await expect(submit('red', 'red-line')).rejects.toMatchObject({ status: 404 })
  expect(retrieve).toHaveBeenCalledTimes(1)
  expect(fetcher).not.toHaveBeenCalled()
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
