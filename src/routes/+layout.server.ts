import type { LayoutServerLoad } from './$types'
import type { ReviewSummary } from '$lib/data/products'
import { sdk } from '$lib/medusa'
import { arePurchasesPaused } from '$lib/server/purchase-availability'
import type { HttpTypes } from '@medusajs/types'

type CategoryHandle = 'red' | 'white' | 'other' | 'packs'
type ProductRating = { rating: number; status: string }
type CatalogProduct = HttpTypes.StoreProduct & { reviews?: (ProductRating | null)[] | null }

const cookieCartKey = 'cart_id'

function isCategoryHandle(handle: string): handle is CategoryHandle {
  return handle === 'red' || handle === 'white' || handle === 'other' || handle === 'packs'
}

function summarizeReviews(reviews: CatalogProduct['reviews']): ReviewSummary | undefined {
  let total = 0
  let count = 0
  for (const review of reviews ?? []) {
    // Medusa can return a null entry for a linked review.
    if (review?.status !== 'published') continue
    const { rating } = review
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) continue
    total += rating
    count++
  }
  if (!count) return undefined
  return { average_rating: total / count, review_count: count }
}

export const load: LayoutServerLoad = async ({ cookies, depends, locals }) => {
  const cartId = cookies.get(cookieCartKey)
  let cart!: HttpTypes.StoreCart

  const { regions } = await sdk.store.region.list()
  const [{ id: regionId }] = regions

  const { products } = await sdk.store.product.list({
    fields:
      '+metadata,*categories,*options,*variants,*variants.options,*variants.calculated_price,*variants.prices,+reviews.rating,+reviews.status',
    region_id: regionId,
  })

  const reviewSummaries: Partial<Record<string, ReviewSummary>> = {}
  const categories = products.reduce(
    (dict, { reviews, ...product }: CatalogProduct) => {
      const summary = summarizeReviews(reviews)
      if (summary) reviewSummaries[product.id] = summary

      for (const category of product.categories ?? []) {
        if (isCategoryHandle(category.handle)) {
          dict[category.handle].push(product)
        }
      }

      return dict
    },
    {
      red: [],
      white: [],
      other: [],
      packs: [],
    } as Record<CategoryHandle, HttpTypes.StoreProduct[]>,
  )

  depends('refresh:cart')

  if (cartId) {
    try {
      const res = await sdk.store.cart.retrieve(cartId, { fields: '+items.total' })
      // checks if cart has been completed
      if (!res.cart.completed_at) {
        cart = res.cart
      }
    } catch (e) {
      console.error('cart.retrieve failed with error: ', e)
    }
  }

  if (!cart) {
    const res = await sdk.store.cart.create({
      region_id: regionId,
    })
    ;({ cart } = res)
    const today = new Date()
    cookies.set(cookieCartKey, cart.id, {
      expires: new Date(today.setMonth(today.getMonth() + 1)),
      path: '/',
    })
  }

  return {
    cart,
    categories,
    reviewSummaries,
    locale: locals.locale,
    purchasesPaused: arePurchasesPaused(),
    region: regions[0],
  }
}
