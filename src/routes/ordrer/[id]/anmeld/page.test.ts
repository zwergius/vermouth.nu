import { render } from 'svelte/server'
import { expect, it, vi } from 'vitest'
import Page from './+page.svelte'
import { actions, load } from './+page.server'
import type { PageProps, PageServerLoadEvent } from './$types'

const { retrieve } = vi.hoisted(() => ({ retrieve: vi.fn() }))
vi.mock('$lib/medusa', () => ({ sdk: { store: { order: { retrieve } } } }))

// Stock IDs and expected product handles are independent. Shared kits come first
// in the reverse relation; two variants of a bottle still mean one product.
const BOTTLES: Record<string, string> = {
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
  const handle = BOTTLES[stock]
  const item = { inventory_item_id: stock }
  const bottle = {
    product: { id: `id-${handle}`, handle, title: `Bottle ${handle}` },
    inventory_items: [item],
  }
  const otherKit = {
    product: { id: 'another-kit', handle: 'other', title: 'Another kit' },
    inventory_items: [item, { inventory_item_id: 'other' }],
  }
  return { ...item, inventory: { variants: [otherKit, bottle, { ...bottle }] } }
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
    for (const name of expected) expect(html).toContain(`Bottle ${name}`)
    expect(html.match(new RegExp(`value="line-${handle}"`, 'g'))).toHaveLength(expected.length)
    expect(html).not.toContain('Package')
  },
)

it('submits the rendered direct source after package inventory becomes unavailable', async () => {
  const combo = pack('forzudo-combo', ['r1', 'w1'])
  const html = await renderOrder([combo, direct, pack('mix-red', ['r2', 'red', 'r1'])])
  expect(html.match(/<form\b/g)).toHaveLength(4)
  const form = html.split('</form>').find((section) => section.includes('value="id-forzudo-rojo"'))
  const product = form?.match(/name="product_id"[^>]*value="([^"]+)"/)?.[1]
  const source = form?.match(/name="line_item_id"[^>]*value="([^"]+)"/)?.[1]
  expect([product, source]).toEqual(['id-forzudo-rojo', 'direct'])
  retrieve.mockResolvedValueOnce({
    order: {
      id: 'order',
      email: 'buyer@example.com',
      items: [{ ...combo, variant: null }, direct],
    },
  })
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(Response.json({}))
  const body = new URLSearchParams({
    product_id: product ?? '',
    line_item_id: source ?? '',
    rating: '5',
  })
  const result = await actions.submitReview({
    params: { id: 'order' },
    fetch: fetcher,
    request: new Request('https://example.com', { method: 'POST', body }),
  } as unknown as Parameters<typeof actions.submitReview>[0])
  expect(result).toMatchObject({ success: true })
  expect(fetcher.mock.calls[0][0]).toBe('/api/products/id-forzudo-rojo/reviews')
  expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body)).metadata.line_item_ids).toEqual([
    'direct',
  ])
})

it('shows verified bottles with a warning instead of substituting an incomplete package', async () => {
  const combo = pack('new-combo', ['w1', 'r1'])
  const html = await renderOrder([
    {
      ...combo,
      variant: { ...combo.variant, inventory_items: [link('w1'), { inventory_item_id: 'r1' }] },
    },
  ])
  expect(html).toContain('Bottle forzudo-blanco')
  expect(html).toContain('Prøv igen senere')
  expect(html).not.toContain('Package')
  expect(html.match(/<form\b/g)).toHaveLength(1)
})

it('keeps standalone purchases reviewable without a catalog match', async () => {
  const html = await renderOrder([
    { ...direct, product_handle: 'retired', product_title: 'Original bottle' },
  ])
  expect(html).toContain('Original bottle')
  expect(html).toContain('value="direct"')
})
