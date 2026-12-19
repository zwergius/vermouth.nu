<script lang="ts">
  import type { ActionResult } from '@sveltejs/kit'
  import { onMount } from 'svelte'
  import { fade } from 'svelte/transition'
  import { Form, Input, Textarea } from '$lib/components/form-controls'
  import type { ReviewableItem } from './reviewable-items'

  type ReviewResult = {
    message?: string
    success?: boolean
    values?: { content?: string; rating?: string; reviewer_name?: string; title?: string }
  }

  const {
    item,
    reviewerName,
    form,
  }: {
    item: ReviewableItem
    reviewerName: string
    form: ReviewResult | null
  } = $props()

  const RATING_OPTIONS = [1, 2, 3, 4, 5]
  let isSubmitting = $state(false)
  let ratingError = $state('')
  let result = $state<ReviewResult>()
  const values = $derived(result?.values ?? form?.values ?? {})
  const message = $derived(result?.message ?? form?.message)
  const submitted = $derived(result?.success || form?.success)

  // A local progress marker only. Never store the email link, review text or buyer details.
  function progressKey(lineId: string) {
    return `reviewed:${lineId}:${item.productId}`
  }

  onMount(() => {
    try {
      if (item.lineItemIds.some((id) => localStorage.getItem(progressKey(id)) === '1')) {
        result = { success: true }
      }
    } catch {
      // Storage may be disabled. The form still works without it.
    }
  })

  function handleRatingInvalid(event: Event) {
    event.preventDefault()
    ratingError = 'Vælg venligst en vurdering.'
  }

  function handleResult(response: ActionResult) {
    if (response.type !== 'success' && response.type !== 'failure') return
    result = response.data as ReviewResult
    if (!result?.success) return
    try {
      localStorage.setItem(progressKey(item.sourceLineId), '1')
    } catch {
      // Keep the confirmation visible even if progress cannot be saved.
    }
  }
</script>

{#if submitted}
  <div class="border border-dark-blue bg-white/40 p-6 text-sm" role="status" aria-live="polite">
    <p class="font-bold">{message ?? 'Tak for din anmeldelse.'}</p>
  </div>
{:else}
  <Form
    action="?/submitReview"
    aria-labelledby="review-heading-{item.productId}"
    class="grid gap-5"
    bind:isSubmitting
    onResult={handleResult}
    reset
  >
    <input name="product_id" type="hidden" value={item.productId} />
    <input name="line_item_id" type="hidden" value={item.sourceLineId} />

    <fieldset class="relative">
      <legend class="mb-3 text-sm font-bold">Din vurdering</legend>
      <div class="grid grid-cols-5 border border-dark-blue">
        {#each RATING_OPTIONS as rating (rating)}
          <label
            class="flex min-h-16 cursor-pointer items-center justify-center border-r border-dark-blue bg-white/40 px-2 text-base font-bold text-brand-blue last:border-r-0 hover:bg-white/70 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-4 has-[:focus-visible]:outline-brand-blue has-[:checked]:bg-brand-blue has-[:checked]:text-white"
          >
            <input
              aria-describedby={ratingError ? `rating-${item.productId}-error` : undefined}
              checked={values.rating === String(rating)}
              class="sr-only"
              name="rating"
              oninvalid={handleRatingInvalid}
              oninput={() => (ratingError = '')}
              required
              type="radio"
              value={rating}
            />
            <span aria-hidden="true">{rating}★</span>
            <span class="sr-only">{rating} ud af 5 stjerner</span>
          </label>
        {/each}
      </div>
      {#if ratingError}
        <p
          id="rating-{item.productId}-error"
          class="absolute -bottom-4 left-0 text-xs leading-4 text-brand-red"
          role="alert"
          transition:fade
        >
          {ratingError}
        </p>
      {/if}
    </fieldset>

    <div>
      <Input
        autocomplete="name"
        id="reviewer-name-{item.productId}"
        label="Navn"
        maxlength={120}
        name="reviewer_name"
        value={values.reviewer_name ?? reviewerName}
      />
    </div>

    <div>
      <Input
        id="review-title-{item.productId}"
        label="Overskrift"
        maxlength={120}
        name="title"
        value={values.title}
      />
    </div>

    <Textarea
      id="review-content-{item.productId}"
      label="Din anmeldelse"
      maxlength={5000}
      name="content"
      value={values.content}
    />

    <div class="relative">
      {#if message}
        <p class="absolute -top-4 left-0 text-xs font-bold leading-4 text-brand-red" role="alert">
          {message}
        </p>
      {/if}
    </div>

    <div class="text-center lg:text-left">
      <button
        class="btn justify-center transition-colors disabled:cursor-not-allowed disabled:bg-brand-blue/60"
        disabled={isSubmitting}
        type="submit"
      >
        {isSubmitting ? 'SENDER...' : 'SEND ANMELDELSE'}
      </button>
    </div>
  </Form>
{/if}
