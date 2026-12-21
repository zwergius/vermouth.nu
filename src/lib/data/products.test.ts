import { describe, expect, it } from 'vitest'
import { getVermouth, vermouths } from './products'

describe('static product data', () => {
  it('resolves a known product handle', () => {
    expect(getVermouth('sardino-rojo')).toBe(vermouths['sardino-rojo'])
  })

  it('lists medals and prizes before standalone scores for every product', () => {
    for (const [handle, { awards = [] }] of Object.entries(vermouths)) {
      const firstScore = awards.findIndex((award) => award.kind === 'score')
      if (firstScore === -1) continue
      expect(
        awards.slice(firstScore).every((award) => award.kind === 'score'),
        handle,
      ).toBe(true)
    }
  })

  it('keeps medal and points from one competition in a single result', () => {
    const london = vermouths['forzudo-blanco'].awards?.filter(
      (award) => award.issuer === 'London Spirits Competition',
    )
    expect(london).toEqual([
      expect.objectContaining({ kind: 'medal', medal: 'Bronze', points: 75, year: 2022 }),
    ])
  })

  it('only lists professional results with sources in the static catalog', () => {
    for (const product of Object.values(vermouths)) {
      for (const award of product.awards ?? []) {
        expect(new URL(award.sourceUrl).protocol).toBe('https:')
        expect(['medal', 'score', 'prize']).toContain(award.kind)
      }
    }
    expect(vermouths['sardino-blanco'].awards).toBeUndefined()
    expect(vermouths['sardino-rojo'].awards).toEqual([
      expect.objectContaining({ kind: 'score', issuer: 'Nicks Wine Merchants', points: 90 }),
    ])
    expect(vermouths['carmeleta-orange'].awards).toEqual([
      expect.objectContaining({ kind: 'score', issuer: 'Guía Peñín', points: 90 }),
    ])
    expect(vermouths.tabira.awards).toEqual([
      expect.objectContaining({
        kind: 'medal',
        issuer: 'CINVE',
        year: 2019,
        medal: 'Sølv',
      }),
    ])
  })

  it.each([
    ['forzudo-rojo', 92, 2018, 'forzudo_rojo_r'],
    ['forzudo-blanco', 91, 2018, 'forzudo_blanco_b'],
    ['carmeleta-orange', 90, 2020, 'carmeleta_orange_b'],
    ['carmeleta-blanco', 91, 2020, 'carmeleta_bianco_b'],
    ['carmeleta-rosso', 91, 2020, 'carmeleta_rosso_ro'],
  ] as const)('links %s to its own Peñín score and tasting year', (handle, points, year, entry) => {
    const scores = vermouths[handle].awards?.filter((award) => award.issuer === 'Guía Peñín')
    expect(scores).toEqual([
      expect.objectContaining({
        kind: 'score',
        points,
        year,
        sourceUrl: `https://guiapenin.wine/guide/vermouth/${entry}/es`,
      }),
    ])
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
  ] as const)('omits shared tasting scores and awards for the %s package', (handle) => {
    expect(vermouths[handle].scores).toBeUndefined()
    expect(vermouths[handle].awards).toBeUndefined()
  })

  it.each([undefined, null, '', 'removed-product'])('rejects an unknown handle %s', (handle) => {
    expect(getVermouth(handle)).toBeNull()
  })
})
