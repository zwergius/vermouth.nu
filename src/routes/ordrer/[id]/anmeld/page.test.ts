import { render } from 'svelte/server'
import { describe, expect, it, vi } from 'vitest'
import Page from './+page.svelte'
import { load } from './+page'
import type { PageLoadEvent } from './$types'

const rojo = { id: 'red', handle: 'forzudo-rojo', title: 'Forzudo Rojo' }
const blanco = { id: 'white', handle: 'forzudo-blanco', title: 'Forzudo Blanco' }
const combo = { id: 'pack', handle: 'forzudo-combo', title: 'Forzudo Combo' }
const tabira = { id: 'tabira', handle: 'tabira', title: 'Tabira' }
const sardino = { id: 'sardino', handle: 'sardino-rojo', title: 'Sardino Rojo' }

const { list } = vi.hoisted(() => ({ list: vi.fn() }))
vi.mock('$lib/medusa', () => ({ sdk: { store: { product: { list } } } }))
list.mockImplementation(({ handle }: { handle: string[] }) => ({
  products: [rojo, blanco, tabira, sardino].filter((product) => handle.includes(product.handle)),
}))

function line(id: string, product: typeof rojo) {
  return {
    id,
    product_id: product.id,
    product_handle: product.handle,
    product_title: product.title,
    quantity: 2,
  }
}

async function renderOrder(items: ReturnType<typeof line>[]) {
  const parent = {
    order: { id: 'order', display_id: 123, items },
    // Neither package member is in the navigation categories.
    categories: { red: [], white: [], packs: [combo], other: [] },
  } as unknown as Awaited<ReturnType<PageLoadEvent['parent']>>
  const reviews = await load({ parent: async () => parent } as PageLoadEvent)
  const data = { ...parent, ...reviews }
  return render(Page, { props: { data, form: null, params: { id: 'order' } } }).body
}

describe('review forms', () => {
  it('shows both Forzudo products with the purchased line, not the package', async () => {
    const html = await renderOrder([line('combo-line', combo)])
    expect(html).toContain('Forzudo Rojo')
    expect(html).toContain('Forzudo Blanco')
    expect(html).not.toContain('Forzudo Combo')
    expect(html.match(/<form\b/g)).toHaveLength(2)
    expect(html.match(/value="combo-line"/g)).toHaveLength(2)
  })

  it('shows one form per product and prefers the direct line even when a package comes first', async () => {
    const redMix = { id: 'mix', handle: 'mix-red', title: 'Blandet RØD' }
    const html = await renderOrder([line('pack', combo), line('direct', rojo), line('mix', redMix)])
    expect(html.match(/value="red"/g)).toHaveLength(1)
    const rojoForm = html.split('</form>').find((form) => form.includes('value="red"'))
    expect(rojoForm).toContain('value="direct"')
    expect(html.match(/value="white"/g)).toHaveLength(1)
    expect(html).toContain('Tabira')
    expect(html).toContain('Sardino Rojo')
    expect(html.match(/<form\b/g)).toHaveLength(4)
  })

  it('shows available products without substituting the package for a missing member', async () => {
    list.mockResolvedValueOnce({ products: [blanco] })
    const html = await renderOrder([line('combo-line', combo)])
    expect(html).toContain('Forzudo Blanco')
    expect(html).toContain('Prøv igen senere')
    expect(html).not.toContain('Forzudo Combo')
    expect(html.match(/<form\b/g)).toHaveLength(1)
  })

  it('keeps standalone purchases reviewable without a catalog match', async () => {
    const bottle = { id: 'original', handle: 'retired', title: 'Original bottle' }
    const html = await renderOrder([line('direct', bottle)])
    expect(html).toContain('Original bottle')
    expect(html).toContain('value="original"')
    expect(html).toContain('value="direct"')
  })
})
