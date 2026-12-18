import type { LayoutServerLoad } from './$types'
import type { ReviewSummary } from '$lib/data/products'
import { sdk } from '$lib/medusa'
import { arePurchasesPaused } from '$lib/server/purchase-availability'
import type { HttpTypes } from '@medusajs/types'

type CategoryHandle = 'red' | 'white' | 'other' | 'packs'
type ProductRating = { rating: number; status: string }
type CatalogProduct = HttpTypes.StoreProduct & { reviews?: ProductRating[] }

const cookieCartKey = 'cart_id'

function isCategoryHandle(handle: string): handle is CategoryHandle {
  return handle === 'red' || handle === 'white' || handle === 'other' || handle === 'packs'
}

function summarizeReviews(reviews: ProductRating[] = []): ReviewSummary | undefined {
  const published = reviews.filter(
    ({ status, rating }) =>
      status === 'published' && Number.isFinite(rating) && rating >= 1 && rating <= 5,
  )
  if (!published.length) return undefined

  const total = published.reduce((sum, { rating }) => sum + rating, 0)
  return {
    // Match the precision of the ratings plugin's product detail response.
    average_rating: Number((total / published.length).toFixed(2)),
    review_count: published.length,
  }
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
