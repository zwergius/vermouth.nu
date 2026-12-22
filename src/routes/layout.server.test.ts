import { expect, it, vi } from 'vitest'
import { load } from './+layout.server'

const listProducts = vi.hoisted(() => vi.fn())

vi.mock('$lib/medusa', () => ({
  sdk: {
    store: {
      region: { list: async () => ({ regions: [{ id: 'region' }] }) },
      product: { list: listProducts },
      cart: { retrieve: async () => ({ cart: { id: 'cart' } }) },
    },
  },
}))

function loadCatalog(products: unknown[]) {
  listProducts.mockReset().mockResolvedValue({ products })
  return load({
    cookies: { get: () => 'cart' },
    depends: vi.fn(),
    locals: { locale: 'da-DK' },
  } as unknown as Parameters<typeof load>[0])
}

it('loads ratings with the catalog and only sends published aggregates to the browser', async () => {
  const product = { id: 'sardino', categories: [{ handle: 'red' }, { handle: 'packs' }] }
  const result = await loadCatalog([
    {
      ...product,
      reviews: [
        { rating: 5, status: 'published' },
        { rating: 4, status: 'published' },
        { rating: 5, status: 'published' },
        { rating: 1, status: 'pending' },
        { rating: 1, status: 'rejected' },
        { rating: 0, status: 'published' },
        { rating: 6, status: 'published' },
        { rating: NaN, status: 'published' },
      ],
    },
  ])

  expect(listProducts).toHaveBeenCalledOnce()
  const { fields } = listProducts.mock.calls[0][0]
  expect(fields.split(',')).toEqual(expect.arrayContaining(['+reviews.rating', '+reviews.status']))
  expect(result?.reviewSummaries).toEqual({ sardino: { average_rating: 14 / 3, review_count: 3 } })
  expect(result?.categories).toEqual({ red: [product], packs: [product], other: [], white: [] })
})

it.each([
  { fours: 51, fives: 50, average: 454 / 101 },
  { fours: 20, fives: 1, average: 85 / 21 },
])(
  'keeps the unrounded average of $fours fours and $fives fives',
  async ({ fours, fives, average }) => {
    const reviews = [
      ...Array(fours).fill({ rating: 4, status: 'published' }),
      ...Array(fives).fill({ rating: 5, status: 'published' }),
    ]
    const result = await loadCatalog([{ id: 'sardino', reviews }])
    expect(result?.reviewSummaries.sardino).toEqual({
      average_rating: average,
      review_count: fours + fives,
    })
  },
)

it('keeps the catalog and published ratings when a linked review is null', async () => {
  const product = { id: 'sardino-combo', categories: [{ handle: 'packs' }] }
  const result = await loadCatalog([
    { ...product, reviews: [{ rating: 4, status: 'published' }, null] },
  ])

  expect(result?.categories.packs).toEqual([product])
  expect(result?.reviewSummaries[product.id]).toEqual({ average_rating: 4, review_count: 1 })
})

it('omits summaries for products without published reviews', async () => {
  const result = await loadCatalog([
    { id: 'missing' },
    { id: 'null-collection', reviews: null },
    { id: 'null-entry', reviews: [null] },
    { id: 'empty', reviews: [] },
    { id: 'unpublished', reviews: [{ rating: 5, status: 'pending' }] },
  ])
  expect(result?.reviewSummaries).toEqual({})
})
