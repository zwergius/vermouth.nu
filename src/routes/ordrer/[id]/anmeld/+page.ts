import type { PageLoad } from './$types'
import { getReviewableItems } from './reviewable-items'

export const load = (async ({ parent }) => {
  const { order } = await parent()
  return getReviewableItems(order)
}) satisfies PageLoad
