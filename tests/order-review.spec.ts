import { expect, test, type Page } from '@playwright/test'

declare const process: {
  env: Record<string, string | undefined>
}

const orderId = process.env.PLAYWRIGHT_ORDER_REVIEW_ORDER_ID ?? 'order_01KRQRKPPW39N3939K59R9K2MM'
const expectedProductTitle = process.env.PLAYWRIGHT_ORDER_REVIEW_PRODUCT_TITLE ?? 'Sardino Rojo'

function reviewForm(page: Page, index: number) {
  const article = page.getByRole('article').nth(index)
  return {
    alert: article.getByRole('alert'),
    content: article.getByLabel('Din anmeldelse'),
    rating: (stars: number) => article.getByRole('radio', { name: `${stars} ud af 5 stjerner` }),
    rate: (stars: number) => article.getByText(`${stars}★`).click(),
    status: article.getByRole('status'),
    submit: article.getByRole('button', { name: 'SEND ANMELDELSE' }),
  }
}

test.describe('order product review page', () => {
  test('customer can open the Danish order summary URL', async ({ page }) => {
    await page.goto(`/ordrer/${orderId}`, { waitUntil: 'domcontentloaded' })

    await expect(page).toHaveURL(new RegExp(`/ordrer/${orderId}$`))
    await expect(page.getByRole('heading', { name: 'TAK for din handel!' })).toBeVisible()
    await expect(page.getByText(`Ordrenummer #`)).toBeVisible()
  })

  test('English order URL redirects to the Danish order summary URL', async ({ page }) => {
    await page.goto(`/orders/${orderId}`, { waitUntil: 'domcontentloaded' })

    await expect(page).toHaveURL(new RegExp(`/ordrer/${orderId}$`))
    await expect(page.getByRole('heading', { name: 'TAK for din handel!' })).toBeVisible()
  })

  test('customer can open product review forms from an order link', async ({ page }) => {
    await page.goto(`/ordrer/${orderId}/anmeld`, { waitUntil: 'domcontentloaded' })

    await expect(page.getByRole('heading', { name: 'Anmeld dine produkter' })).toBeVisible()
    await expect(page.getByText(`Ordre #`)).toBeVisible()

    if (expectedProductTitle) {
      await expect(page.getByRole('heading', { name: expectedProductTitle })).toBeVisible()
    }

    const firstReviewForm = page.locator('form').first()
    await expect(firstReviewForm.getByRole('group', { name: 'Din vurdering' })).toBeVisible()
    await expect(firstReviewForm.getByLabel('Navn')).toBeVisible()
    await expect(firstReviewForm.getByLabel('Din anmeldelse')).toBeVisible()
    await expect(firstReviewForm.getByLabel('Email')).toHaveCount(0)
    await expect(firstReviewForm.getByRole('button', { name: 'SEND ANMELDELSE' })).toBeVisible()
  })

  test('reviewing one product leaves the other available now and on return', async ({ page }) => {
    const url = `/ordrer/${orderId}/anmeld`
    // Intercept the action, never post a real review for the test order.
    await page.route('**/ordrer/**', async (route) => {
      const request = route.request()
      if (request.method() !== 'POST') return route.continue()

      expect(request.headers()['x-sveltekit-action']).toBe('true')
      expect(request.url()).toContain('?/submitReview')
      const fields = new URLSearchParams(request.postData() ?? '')
      expect(fields.get('rating')).toBe('5')
      expect(fields.get('line_item_id')).toBeTruthy()
      const productId = fields.get('product_id')
      expect(productId).toBeTruthy()
      await route.fulfill({
        json: {
          type: 'success',
          status: 200,
          // SvelteKit's enhanced forms expect devalue-encoded action data.
          data: JSON.stringify([
            { productId: 1, success: 2, message: 3 },
            productId,
            true,
            'Tak for din anmeldelse.',
          ]),
        },
      })
    })

    // Wait for the order layout to hydrate before exercising the enhanced form.
    await page.goto(url, { waitUntil: 'networkidle' })
    const first = reviewForm(page, 0)
    const second = reviewForm(page, 1)
    await second.submit.click()
    await expect(second.alert).toHaveText('Vælg venligst en vurdering.')
    await expect(second.rating(1)).toHaveAccessibleDescription('Vælg venligst en vurdering.')
    await expect(first.alert).toHaveCount(0)
    await second.content.fill('Min kladde')
    await second.rate(3)
    await expect(second.alert).toHaveCount(0)
    await first.rate(5)
    await first.submit.click()
    await expect(first.status).toContainText('Tak for din anmeldelse')
    await expect(second.submit).toBeEnabled()
    await expect(second.content).toHaveValue('Min kladde')
    await expect(second.rating(3)).toBeChecked()

    await page.goto(url, { waitUntil: 'networkidle' })
    await expect(second.submit).toBeEnabled()
    await expect(first.submit).toBeEnabled()
    await expect(first.status).toHaveCount(0)
    await expect(second.content).toHaveValue('')
  })
})
