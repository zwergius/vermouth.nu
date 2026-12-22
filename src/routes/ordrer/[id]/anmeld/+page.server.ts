import { FetchError } from '@medusajs/js-sdk'
import type { HttpTypes } from '@medusajs/types'
import { error, fail } from '@sveltejs/kit'
import { getVermouth } from '$lib/data/products'
import { sdk } from '$lib/medusa'
import type { Actions, PageServerLoad } from './$types'

type ReviewableItem = {
  productId: string
  productHandle: string | null
  title: string
  image: string | null
  sourceLineId: string
  lineItemIds: string[]
}

type Product = Pick<HttpTypes.StoreProduct, 'id' | 'handle' | 'title' | 'categories'>

// StoreProductVariant omits this optional Store API projection.
type OrderedVariant = HttpTypes.StoreProductVariant & { inventory_items?: InventoryLink[] }
type InventoryLink = {
  inventory_item_id: string
  inventory?: {
    variants?: { product?: Product; inventory_items?: { inventory_item_id: string }[] }[]
  }
}

type CreateProductReviewInput = {
  rating: number
  title?: string
  content?: string
  reviewer_name?: string
  reviewer_email?: string
  metadata?: Record<string, unknown>
}

const MAX_TITLE_LENGTH = 120
const MAX_CONTENT_LENGTH = 5000
const MAX_REVIEWER_NAME_LENGTH = 120

function getString(value: FormDataEntryValue | null) {
  return typeof value === 'string' ? value.trim() : ''
}

// Even if the variant disappears, a known package must never become a direct purchase.
const PACKAGE_HANDLES = new Set([
  'forzudo-combo',
  'sardino-combo',
  'carmeleta-combo',
  'mix-red',
  'mix-white',
  'mix-trio',
  'nytaars-saettet',
])
const ORDER_FIELDS = [
  'id,display_id,email,items.id,items.product_id,items.product_handle,items.product_title,items.title',
  'items.variant.product.categories.handle',
  'items.variant.inventory_items.inventory_item_id',
].join(',')
const REVIEW_FIELDS = [
  ORDER_FIELDS,
  'items.variant.inventory_items.inventory.variants.product.id',
  'items.variant.inventory_items.inventory.variants.product.handle',
  'items.variant.inventory_items.inventory.variants.product.title',
  'items.variant.inventory_items.inventory.variants.product.categories.handle',
  'items.variant.inventory_items.inventory.variants.inventory_items.inventory_item_id',
].join(',')

async function getOrder(orderId: string) {
  // A reduced projection can still verify direct purchases, never package members.
  for (const fields of [REVIEW_FIELDS, ORDER_FIELDS]) {
    try {
      const { order } = await sdk.store.order.retrieve(orderId, { fields })
      return order
    } catch (cause) {
      if (cause instanceof FetchError && cause.status === 404) {
        error(404, 'Ordren blev ikke fundet.')
      }
    }
  }
  console.error('Review order retrieval failed')
  error(503, 'Ordren kunne ikke hentes. Prøv igen senere.')
}

function hasPackageMarker(handle: string | null, categories: Product['categories']) {
  return (
    categories?.some((category) => category.handle === 'packs') || PACKAGE_HANDLES.has(handle ?? '')
  )
}

function getPackageMember(link: InventoryLink, packageId: string) {
  if (!link?.inventory_item_id) return
  let ownerId: string | undefined
  let member: Product | undefined
  for (const variant of link.inventory?.variants ?? []) {
    // Other packages share this stock, even when their product details are incomplete.
    if ((variant?.inventory_items?.length ?? 0) > 1) continue
    const { product } = variant ?? {}
    if (!product) return
    const { id, handle, title, categories } = product
    if (id === packageId || hasPackageMarker(handle, categories)) continue

    // An incomplete variant can identify a competing owner, but cannot prove membership.
    if (!id || (ownerId && ownerId !== id)) return
    ownerId = id
    if (!handle || !title) continue
    if (variant.inventory_items?.[0]?.inventory_item_id === link.inventory_item_id) member = product
  }
  return member
}

function getReviewableItems(items: HttpTypes.StoreOrderLineItem[]) {
  const products = new Map<string, ReviewableItem>()
  const incompleteLines = new Set<string>()

  function addProduct(
    line: HttpTypes.StoreOrderLineItem,
    id: string,
    handle: string | null,
    title: string,
  ) {
    const existing = products.get(id)
    if (existing) {
      if (!existing.lineItemIds.includes(line.id)) existing.lineItemIds.push(line.id)
      // The direct source remains verifiable during an inventory outage.
      if (line.product_id === id) existing.sourceLineId = line.id
      return
    }
    products.set(id, {
      productId: id,
      productHandle: handle,
      title,
      image: getVermouth(handle)?.image ?? null,
      sourceLineId: line.id,
      lineItemIds: [line.id],
    })
  }

  for (const line of items) {
    if (!line.id || !line.product_id) {
      incompleteLines.add(line.id)
      continue
    }
    const variant: OrderedVariant | undefined = line.variant
    const inventoryItems = variant?.inventory_items ?? []
    if (
      inventoryItems.length > 1 ||
      hasPackageMarker(line.product_handle, variant?.product?.categories)
    ) {
      if (inventoryItems.length < 2) incompleteLines.add(line.id)
      for (const link of inventoryItems) {
        const member = getPackageMember(link, line.product_id)
        if (member) addProduct(line, member.id, member.handle, member.title)
        else incompleteLines.add(line.id)
      }
      continue
    }

    // Missing inventory alone cannot distinguish an unknown package from a retired product.
    if (inventoryItems[0]?.inventory_item_id || getVermouth(line.product_handle)) {
      addProduct(line, line.product_id, line.product_handle, line.product_title ?? line.title)
    } else {
      incompleteLines.add(line.id)
    }
  }
  return { products, incompleteLines }
}

export const load = (async ({ params }) => {
  const order = await getOrder(params.id)
  const { products, incompleteLines } = getReviewableItems(order.items ?? [])
  return {
    reviewableItems: [...products.values()],
    hasUnavailableProducts: incompleteLines.size > 0,
  }
}) satisfies PageServerLoad

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function getReviewPayload(formData: FormData, order: HttpTypes.StoreOrder, item: ReviewableItem) {
  const rating = Number(formData.get('rating'))
  const title = getString(formData.get('title'))
  const content = getString(formData.get('content'))
  const reviewerName = getString(formData.get('reviewer_name')) || 'anonym'
  const reviewerEmail = order.email?.trim() ?? ''

  const errors: string[] = []

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.push('Vælg en vurdering mellem 1 og 5.')
  }

  if (title.length > MAX_TITLE_LENGTH) {
    errors.push(`Overskriften må højst være ${MAX_TITLE_LENGTH} tegn.`)
  }

  if (content.length > MAX_CONTENT_LENGTH) {
    errors.push(`Anmeldelsen må højst være ${MAX_CONTENT_LENGTH} tegn.`)
  }

  if (reviewerName.length > MAX_REVIEWER_NAME_LENGTH) {
    errors.push(`Navnet må højst være ${MAX_REVIEWER_NAME_LENGTH} tegn.`)
  }

  if (!reviewerEmail || !isValidEmail(reviewerEmail)) {
    errors.push('Ordren mangler en gyldig email til anmeldelsen.')
  }

  const payload: CreateProductReviewInput = {
    rating,
    metadata: {
      line_item_ids: item.lineItemIds,
      order_display_id: order.display_id,
      order_id: order.id,
      product_handle: item.productHandle,
    },
  }

  if (title) payload.title = title
  if (content) payload.content = content
  if (reviewerName) payload.reviewer_name = reviewerName
  if (reviewerEmail) payload.reviewer_email = reviewerEmail

  return {
    errors,
    payload,
    values: {
      content,
      rating: Number.isInteger(rating) ? String(rating) : '',
      reviewer_name: reviewerName === 'anonym' ? '' : reviewerName,
      title,
    },
  }
}

export const actions = {
  submitReview: async ({ fetch, params, request }) => {
    const order = await getOrder(params.id)
    const { products, incompleteLines } = getReviewableItems(order.items ?? [])
    const formData = await request.formData()
    const productId = getString(formData.get('product_id'))
    const lineItemId = getString(formData.get('line_item_id'))
    const item = products.get(productId)

    if (!item?.lineItemIds.includes(lineItemId)) {
      if (incompleteLines.has(lineItemId)) {
        return fail(503, { message: 'Produkterne kunne ikke hentes. Prøv igen.', productId })
      }
      return fail(403, {
        message: 'Produktet hører ikke til denne ordre.',
        productId,
      })
    }

    const { errors, payload, values } = getReviewPayload(formData, order, item)

    if (errors.length) {
      return fail(400, {
        message: errors[0],
        productId,
        values,
      })
    }

    const response = await fetch(`/api/products/${encodeURIComponent(productId)}/reviews`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
    const responseBody = await response.json().catch(() => ({}))

    if (!response.ok) {
      return fail(response.status, {
        message:
          typeof responseBody.message === 'string'
            ? responseBody.message
            : 'Anmeldelsen kunne ikke sendes.',
        productId,
        values,
      })
    }

    return {
      message: 'Tak for din anmeldelse. Den bliver synlig, når den er godkendt.',
      productId,
      success: true,
    }
  },
} satisfies Actions
