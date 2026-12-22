<script lang="ts">
  import type { ActionResult } from '@sveltejs/kit'
  import { fade } from 'svelte/transition'
  import { Form, Input, Textarea } from '$lib/components/form-controls'
  import { thumbnailSrcSet } from '$lib/helpers/images'
  import type { PageProps } from './$types'

  const RATING_OPTIONS = [1, 2, 3, 4, 5]
  const { data, form }: PageProps = $props()
  const address = $derived(data.order.shipping_address ?? data.order.billing_address)
  const reviewerName = $derived([address?.first_name, address?.last_name].filter(Boolean).join(' '))
  const defaults = $derived({ content: '', rating: '', reviewer_name: reviewerName, title: '' })

  function createReviewForm() {
    const state = $state({
      submitting: false,
      ratingError: false,
      rating: '',
      result: null as PageProps['form'],
    })

    function handleResult(response: ActionResult) {
      if (response.type === 'success' || response.type === 'failure') {
        state.result = response.data as PageProps['form']
      }
    }

    function handleRatingInvalid(event: Event) {
      event.preventDefault()
      state.ratingError = true
    }

    function handleRatingInput(event: Event & { currentTarget: HTMLInputElement }) {
      state.rating = event.currentTarget.value
      state.ratingError = false
    }

    return { state, handleResult, handleRatingInvalid, handleRatingInput }
  }
</script>

<svelte:head>
  <title>Anmeld ordre #{data.order.display_id} | Vermouth.nu</title>
</svelte:head>

<section class="content border-b border-black">
  <p class="text-xs font-bold uppercase">Ordre #{data.order.display_id}</p>
  <h1>Anmeld dine produkter</h1>
  <p>Fortæl os, hvad du synes om dine produkter. Anmeldelser bliver synlige, når de er godkendt.</p>
</section>

<section class="border-b border-black px-4 py-8 lg:px-20 lg:py-16">
  <div class="mx-auto max-w-5xl">
    {#if data.hasUnavailableProducts}
      <p role="status">Vi kunne ikke hente alle produkter i din ordre. Prøv igen senere.</p>
    {/if}
    {#each data.reviewableItems as item (`${data.order.id}:${item.productId}`)}
      {@const { state, handleResult, handleRatingInvalid, handleRatingInput } = createReviewForm()}
      {@const result = state.result ?? (form?.productId === item.productId ? form : null)}
      {@const values = result?.values ?? defaults}
      <article class="border-b border-black py-8 first:pt-0 last:border-b-0">
        <div class="grid gap-8 lg:grid-cols-[14rem_1fr] lg:gap-12">
          <div class="flex flex-col items-center">
            {#if item.image}
              <img
                alt={item.title}
                class="aspect-square w-full max-w-48 object-cover"
                height="192"
                loading="lazy"
                sizes="(max-width: 1024px) 12rem, 12rem"
                src="{item.image}/w=192,h=192,fit=cover"
                srcset={thumbnailSrcSet(item.image)}
                width="192"
              />
            {/if}
          </div>

          <div>
            <h2
              id="review-heading-{item.productId}"
              class="mb-2 text-center text-lg font-bold text-brand-blue lg:mb-0 lg:text-left"
            >
              {item.title}
            </h2>
            {#if result?.success}
              <div
                class="border border-dark-blue bg-white/40 p-6 text-sm"
                role="status"
                aria-live="polite"
              >
                <p class="font-bold">{result.message}</p>
              </div>
            {:else}
              <Form
                action="?/submitReview"
                aria-labelledby="review-heading-{item.productId}"
                class="grid gap-5"
                bind:isSubmitting={state.submitting}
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
                          aria-describedby={state.ratingError
                            ? `rating-${item.productId}-error`
                            : undefined}
                          checked={(state.rating || values.rating) === String(rating)}
                          class="sr-only"
                          name="rating"
                          oninvalid={handleRatingInvalid}
                          oninput={handleRatingInput}
                          required
                          type="radio"
                          value={rating}
                        />
                        <span aria-hidden="true">{rating}★</span>
                        <span class="sr-only">{rating} ud af 5 stjerner</span>
                      </label>
                    {/each}
                  </div>
                  {#if state.ratingError}
                    <p
                      id="rating-{item.productId}-error"
                      class="absolute -bottom-4 left-0 text-xs leading-4 text-brand-red"
                      role="alert"
                      transition:fade
                    >
                      Vælg venligst en vurdering.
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
                    value={values.reviewer_name}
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
                  {#if result?.message}
                    <p
                      class="absolute -top-4 left-0 text-xs font-bold leading-4 text-brand-red"
                      role="alert"
                    >
                      {result.message}
                    </p>
                  {/if}
                </div>

                <div class="text-center lg:text-left">
                  <button
                    class="btn justify-center transition-colors disabled:cursor-not-allowed disabled:bg-brand-blue/60"
                    disabled={state.submitting}
                    type="submit"
                  >
                    {state.submitting ? 'SENDER...' : 'SEND ANMELDELSE'}
                  </button>
                </div>
              </Form>
            {/if}
          </div>
        </div>
      </article>
    {/each}
    {#if !data.reviewableItems.length && !data.hasUnavailableProducts}
      <div class="mx-auto max-w-xl text-center">
        <h2 class="mb-4 text-base font-bold">Ingen produkter at anmelde</h2>
        <p class="text-sm">Vi kunne ikke finde produkter på ordren, der kan anmeldes.</p>
      </div>
    {/if}
  </div>
</section>
