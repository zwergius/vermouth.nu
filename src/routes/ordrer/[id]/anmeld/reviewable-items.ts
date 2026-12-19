import type { HttpTypes } from '@medusajs/types'
import { getVermouth } from '$lib/data/products'
import { sdk } from '$lib/medusa'

export type ReviewableItem = {
  productId: string
  productHandle: string | null
  title: string
  image: string | null
  sourceLineId: string
  lineItemIds: string[]
}

export async function getReviewableItems(order: HttpTypes.StoreOrder) {
  const lines = (order.items ?? []).map((item) => ({
    item,
    contents: getVermouth(item.product_handle)?.packageContents,
  }))
  const handles = new Set(lines.flatMap(({ contents }) => contents ?? []))
  const byHandle = new Map<string, HttpTypes.StoreProduct>()
  if (handles.size) {
    try {
      const { products } = await sdk.store.product.list({
        handle: [...handles],
        fields: 'id,handle,title',
        limit: handles.size,
      })
      for (const product of products) byHandle.set(product.handle, product)
    } catch {
      // Direct purchases still have authoritative product IDs on the order.
      console.error('Could not load products for package reviews')
    }
  }

  const byProductId = new Map<string, ReviewableItem>()
  let missingPackageProducts = false

  function addProduct(
    line: HttpTypes.StoreOrderLineItem,
    id: string,
    handle: string | null,
    title: string,
  ) {
    const existing = byProductId.get(id)
    if (existing) {
      existing.lineItemIds.push(line.id)
      // Prefer a line that remains verifiable if the catalog goes offline after page load.
      if (line.product_id === id) existing.sourceLineId = line.id
      return
    }

    byProductId.set(id, {
      productId: id,
      productHandle: handle,
      title,
      image: getVermouth(handle)?.image ?? null,
      sourceLineId: line.id,
      lineItemIds: [line.id],
    })
  }

  for (const { item, contents } of lines) {
    if (!item.product_id) continue

    if (!contents) {
      addProduct(item, item.product_id, item.product_handle, item.product_title ?? item.title)
      continue
    }

    for (const handle of contents) {
      const product = byHandle.get(handle)
      if (product) addProduct(item, product.id, handle, product.title)
      else missingPackageProducts = true
    }
  }

  return { reviewableItems: Array.from(byProductId.values()), missingPackageProducts }
}
