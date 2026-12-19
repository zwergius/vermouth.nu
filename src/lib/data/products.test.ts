import { describe, expect, it } from 'vitest'
import { getVermouth, vermouths } from './products'

describe('static product data', () => {
  it('resolves a known product handle', () => {
    expect(getVermouth('sardino-rojo')).toBe(vermouths['sardino-rojo'])
  })

  it('provides bottle and lifestyle photos for 7 Artemisiæ', () => {
    const product = getVermouth('7-artemisiae')
    expect(product?.variantImages?.['7-artemisiae-75cl-bottle']?.url).toBe(product?.image)
    expect(product?.extraImages).toHaveLength(2)
  })

  it('presents both bottles and strengths in Nytårs Sættet', () => {
    const product = getVermouth('nytaars-saettet')
    expect(product?.alcoholPercentage).toBe('18% / 15%')
    expect(product?.taste).toContain('7 Artemisiæ')
    expect(product?.taste).toContain('Carmeleta Orange')
    expect(product?.extraImages).toHaveLength(2)
  })

  it.each([
    'forzudo-combo',
    'sardino-combo',
    'carmeleta-combo',
    'mix-red',
    'mix-white',
    'mix-trio',
    'nytaars-saettet',
  ] as const)('uses individual products instead of shared tasting scores for %s', (handle) => {
    expect(vermouths[handle].scores).toBeUndefined()
    const contents = vermouths[handle].packageContents ?? []
    expect(contents.length).toBeGreaterThan(1)
    for (const product of contents) {
      expect(vermouths[product].packageContents).toBeUndefined()
    }
  })

  it.each([undefined, null, '', 'removed-product'])('rejects an unknown handle %s', (handle) => {
    expect(getVermouth(handle)).toBeNull()
  })
})
