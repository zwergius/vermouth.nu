import { render } from 'svelte/server'
import { beforeEach, expect, it, vi } from 'vitest'
import Page from './+page.svelte'
import { actions, load } from './+page.server'
import type { PageProps, PageServerLoadEvent } from './$types'

const { retrieve } = vi.hoisted(() => ({ retrieve: vi.fn() }))
vi.mock('$lib/medusa', () => ({ sdk: { store: { order: { retrieve } } } }))

const fetcher = vi.fn<typeof fetch>()
const order = { id: 'order', display_id: 123, email: 'buyer@example.com' }
const direct = {
  id: 'direct',
  product_id: 'id-forzudo-rojo',
  product_handle: 'forzudo-rojo',
  product_title: 'Forzudo Rojo',
  quantity: 3,
  variant: { inventory_items: [{ inventory_item_id: 'r1' }] },
}

// Stock IDs and expected products are independent of the purchased package handle.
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
  return { ...item, inventory: { variants: [otherKit, variant] } }
}

function pack(handle: string, stock: string[]) {
  return {
    id: `line-${handle}`,
    product_id: `id-${handle}`,
    product_handle: handle,
    product_title: 'Package',
    quantity: 2,
    variant: { inventory_items: stock.map(link) },
  }
}

beforeEach(() => {
  retrieve.mockReset()
  fetcher.mockReset().mockResolvedValue(Response.json({}))
})

async function renderOrder(items: unknown[]) {
  retrieve.mockResolvedValue({ order: { ...order, items } })
  const params = { id: order.id }
  const reviews = await load({ params } as PageServerLoadEvent)
  const data = { order, ...reviews } as unknown as PageProps['data']
  return render(Page, { props: { data, form: null, params } }).body
}

function renderedPair(html: string, productId: string): [string, string] {
  const form = html.split('</form>').find((section) => section.includes(`value="${productId}"`))
  return [
    form?.match(/name="product_id"[^>]*value="([^"]+)"/)?.[1] ?? '',
    form?.match(/name="line_item_id"[^>]*value="([^"]+)"/)?.[1] ?? '',
  ]
}

function submit(productId: string, lineId: string) {
  const body = new URLSearchParams({ product_id: productId, line_item_id: lineId, rating: '5' })
  return actions.submitReview({
    params: { id: order.id },
    fetch: fetcher,
    request: new Request('https://example.com', { method: 'POST', body }),
  } as unknown as Parameters<typeof actions.submitReview>[0])
}

function expectReview(productId: string, lines: string[]) {
  expect(fetcher).toHaveBeenCalledTimes(1)
  const [url, options] = fetcher.mock.calls[0]
  expect(url).toBe(`/api/products/${productId}/reviews`)
  expect(JSON.parse(String(options?.body)).metadata.line_item_ids).toEqual(lines)
}

const PACKAGES: [string, string[], string[]][] = [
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
]

function productIds(html: string) {
  return [...html.matchAll(/name="product_id"[^>]*value="([^"]+)"/g)]
    .map((match) => match[1])
    .sort()
}

it.each(PACKAGES)('shows only members of %s', async (handle, stock, expected) => {
  const combo = pack(handle, stock)
  const html = await renderOrder([combo])
  expect(productIds(html)).toEqual(expected.map((name) => `id-${name}`).sort())
  expect(html.match(/<form\b/g)).toHaveLength(expected.length)
  for (const name of expected) {
    expect(html).toContain(`Product ${name}`)
    expect(renderedPair(html, `id-${name}`)).toEqual([`id-${name}`, combo.id])
  }
  expect(await submit(combo.product_id, combo.id)).toMatchObject({ status: 403 })
  expect(fetcher).not.toHaveBeenCalled()
  const pair = renderedPair(html, `id-${expected[0]}`)
  expect(await submit(...pair)).toMatchObject({ success: true })
  expectReview(pair[0], [combo.id])
})

it.each(PACKAGES)('omits only %s when its variant is missing', async (handle, stock) => {
  const combo = pack(handle, stock)
  const html = await renderOrder([{ ...combo, variant: undefined }, direct])
  expect(html).toContain('Prøv igen senere')
  expect(html.match(/<form\b/g)).toHaveLength(1)
  expect(await submit(combo.product_id, combo.id)).toMatchObject({ status: 403 })
  expect(fetcher).not.toHaveBeenCalled()
  expect(await submit(...renderedPair(html, direct.product_id))).toMatchObject({ success: true })
  expectReview(direct.product_id, [direct.id])
})

it('checks a rendered member and source with one fresh inventory read each time', async () => {
  const combo = pack('new-combo', ['r1', 'w1'])
  const html = await renderOrder([combo, direct])
  expect(retrieve).toHaveBeenCalledTimes(1)
  const [product, line] = renderedPair(html, 'id-forzudo-blanco')
  expect([product, line]).toEqual(['id-forzudo-blanco', combo.id])
  expect(await submit(product, line)).toMatchObject({ success: true })
  expectReview(product, [combo.id])
  expect(retrieve).toHaveBeenCalledTimes(2)
  for (const [id, { fields }] of retrieve.mock.calls) {
    expect(id).toBe(order.id)
    expect(fields.split(',')).toEqual(
      expect.arrayContaining([
        'items.variant.inventory_items.inventory_item_id',
        'items.variant.inventory_items.inventory.variants.product.id',
        'items.variant.inventory_items.inventory.variants.product.handle',
        'items.variant.inventory_items.inventory.variants.product.title',
        'items.variant.inventory_items.inventory.variants.inventory_items.inventory_item_id',
      ]),
    )
  }
  expect(await submit(product, direct.id)).toMatchObject({ status: 403 })
  expect(fetcher).toHaveBeenCalledTimes(1)
})

it.each(['direct first', 'package first'])('prefers the direct line (%s)', async (orderBy) => {
  const combo = pack('forzudo-combo', ['r1', 'w1'])
  const mix = pack('mix-red', ['r2', 'red', 'r1'])
  const items = orderBy === 'direct first' ? [direct, combo, mix] : [combo, direct, mix]
  const html = await renderOrder(items)
  expect(productIds(html)).toEqual([
    'id-forzudo-blanco',
    'id-forzudo-rojo',
    'id-sardino-rojo',
    'id-tabira',
  ])
  const pair = renderedPair(html, direct.product_id)
  expect(pair).toEqual([direct.product_id, direct.id])

  // Only the combo loses its links between display and submission.
  const remaining = items.map((item) => (item === combo ? { ...combo, variant: undefined } : item))
  retrieve.mockResolvedValue({ order: { ...order, items: remaining } })
  expect(await submit(direct.product_id, combo.id)).toMatchObject({ status: 403 })
  expect(fetcher).not.toHaveBeenCalled()
  expect(await submit(...pair)).toMatchObject({ success: true })
  expectReview(direct.product_id, [direct.id, mix.id])
})

it('keeps verified members of a partially available package', async () => {
  const combo = pack('new-combo', ['w1', 'r1'])
  const variant = { inventory_items: [link('w1'), { inventory_item_id: 'r1' }] }
  const html = await renderOrder([{ ...combo, variant }])
  expect(html).toContain('Prøv igen senere')
  expect(html.match(/<form\b/g)).toHaveLength(1)
  expect(await submit('id-forzudo-rojo', combo.id)).toMatchObject({ status: 403 })
  expect(fetcher).not.toHaveBeenCalled()
  const pair = renderedPair(html, 'id-forzudo-blanco')
  expect(await submit(...pair)).toMatchObject({ success: true })
  expectReview('id-forzudo-blanco', [combo.id])
})

it.each(['forzudo-rojo', 'retired'])('requires inventory for %s', async (handle) => {
  const item = { ...direct, product_handle: handle }
  const html = await renderOrder([{ ...item, variant: undefined }])
  expect(html).toContain('Prøv igen senere')
  expect(html).not.toContain('<form')
  expect(await submit(item.product_id, item.id)).toMatchObject({ status: 403 })
  expect(fetcher).not.toHaveBeenCalled()

  const verified = await renderOrder([item])
  expect(verified).not.toContain('Prøv igen senere')
  const pair = renderedPair(verified, item.product_id)
  expect(await submit(...pair)).toMatchObject({ success: true })
  expectReview(item.product_id, [item.id])
})
