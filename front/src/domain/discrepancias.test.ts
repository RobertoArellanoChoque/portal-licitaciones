import { describe, expect, it } from 'vitest'
import {
  detectarNumeracionInconsistente,
  sumaCoincideConItems,
  type ReferenciaNumeracion,
} from './discrepancias'

const VOLUMENES = 'Cuadro de volúmenes'
const HITOS = 'Cuadro de hitos'

describe('detectarNumeracionInconsistente', () => {
  it('flags the empedrado item: 5 in the volumes table, 8 in the milestone table', () => {
    const referencias: ReferenciaNumeracion[] = [
      { itemId: 'empedrado', itemDescripcion: 'Empedrado', fuente: VOLUMENES, numeracionEnFuente: '5' },
      { itemId: 'empedrado', itemDescripcion: 'Empedrado', fuente: HITOS, numeracionEnFuente: '8' },
    ]
    expect(detectarNumeracionInconsistente(referencias)).toEqual([
      {
        itemId: 'empedrado',
        itemDescripcion: 'Empedrado',
        fuentes: [
          { fuente: VOLUMENES, numeracion: '5' },
          { fuente: HITOS, numeracion: '8' },
        ],
        mensaje: 'El ítem «Empedrado» tiene numeración distinta según la fuente: 5 en Cuadro de volúmenes; 8 en Cuadro de hitos.',
      },
    ])
  })

  it('yields no finding for an item numbered the same everywhere', () => {
    expect(
      detectarNumeracionInconsistente([
        { itemId: 'replanteo', fuente: VOLUMENES, numeracionEnFuente: '1' },
        { itemId: 'replanteo', fuente: HITOS, numeracionEnFuente: '1' },
      ]),
    ).toEqual([])
  })

  it('names every source when there are three different numberings', () => {
    const r = detectarNumeracionInconsistente([
      { itemId: 'x', fuente: 'Volúmenes', numeracionEnFuente: '4' },
      { itemId: 'x', fuente: 'Cuerpo ETP', numeracionEnFuente: '6' },
      { itemId: 'x', fuente: 'Índice ETP', numeracionEnFuente: '7' },
    ])
    expect(r).toHaveLength(1)
    expect(r[0]?.fuentes).toEqual([
      { fuente: 'Volúmenes', numeracion: '4' },
      { fuente: 'Cuerpo ETP', numeracion: '6' },
      { fuente: 'Índice ETP', numeracion: '7' },
    ])
  })

  it('still lists every source when only one of them disagrees', () => {
    const r = detectarNumeracionInconsistente([
      { itemId: 'x', fuente: 'A', numeracionEnFuente: '3' },
      { itemId: 'x', fuente: 'B', numeracionEnFuente: '3' },
      { itemId: 'x', fuente: 'C', numeracionEnFuente: '9' },
    ])
    expect(r[0]?.fuentes.map((f) => f.fuente)).toEqual(['A', 'B', 'C'])
  })

  it('returns one finding per inconsistent item and ignores consistent ones', () => {
    const r = detectarNumeracionInconsistente([
      { itemId: 'a', fuente: 'A', numeracionEnFuente: '1' },
      { itemId: 'a', fuente: 'B', numeracionEnFuente: '1' },
      { itemId: 'b', fuente: 'A', numeracionEnFuente: '2' },
      { itemId: 'b', fuente: 'B', numeracionEnFuente: '3' },
      { itemId: 'c', fuente: 'A', numeracionEnFuente: '4' },
      { itemId: 'c', fuente: 'B', numeracionEnFuente: '5' },
    ])
    expect(r.map((f) => f.itemId)).toEqual(['b', 'c'])
  })

  it('an item that appears in a single source cannot be inconsistent', () => {
    expect(
      detectarNumeracionInconsistente([{ itemId: 'solo', fuente: 'A', numeracionEnFuente: '7' }]),
    ).toEqual([])
  })

  it('ignores surrounding whitespace when comparing numberings', () => {
    expect(
      detectarNumeracionInconsistente([
        { itemId: 'a', fuente: 'A', numeracionEnFuente: '5' },
        { itemId: 'a', fuente: 'B', numeracionEnFuente: ' 5 ' },
      ]),
    ).toEqual([])
  })

  it('empty input yields no findings', () => {
    expect(detectarNumeracionInconsistente([])).toEqual([])
  })
})

describe('sumaCoincideConItems', () => {
  // Real amounts of items 1 to 4 of the empedrado works.
  const items = [
    { numeracion: '1', monto: 17791.12 },
    { numeracion: '2', monto: 133249.95 },
    { numeracion: '3', monto: 28761.84 },
    { numeracion: '4', monto: 287985.83 },
  ]

  it('Bs 467.788,74 does NOT match item 4 alone but matches the sum of items 1+2+3+4', () => {
    const r = sumaCoincideConItems({ montoDeclarado: 467788.74, items })
    expect(r.coincide).toBe(true)
    expect(r.coincidencias).toEqual([
      {
        tipo: 'suma',
        desde: 0,
        hasta: 3,
        items: ['1', '2', '3', '4'],
        suma: 467788.74,
      },
    ])
    expect(r.coincidencias.some((c) => c.tipo === 'item')).toBe(false)
  })

  it('Bs 287.985,83 matches item 4 as a single item', () => {
    const r = sumaCoincideConItems({ montoDeclarado: 287985.83, items })
    expect(r.coincidencias).toEqual([
      { tipo: 'item', desde: 3, hasta: 3, items: ['4'], suma: 287985.83 },
    ])
  })

  it('matches a contiguous run in the middle (2+3)', () => {
    const r = sumaCoincideConItems({ montoDeclarado: 162011.79, items })
    expect(r.coincidencias).toMatchObject([{ tipo: 'suma', items: ['2', '3'] }])
  })

  it('does not match a non-contiguous combination (1+4)', () => {
    const r = sumaCoincideConItems({ montoDeclarado: 305776.95, items })
    expect(r).toEqual({ coincide: false, coincidencias: [] })
  })

  it('is exact even when a float sum would drift', () => {
    // In this order the naive float sum is 467788.74000000005.
    const drift = [items[0]!, items[1]!, items[3]!, items[2]!]
    expect(drift.reduce((acc, i) => acc + i.monto, 0)).not.toBe(467788.74)
    const r = sumaCoincideConItems({ montoDeclarado: 467788.74, items: drift })
    expect(r.coincidencias).toMatchObject([{ tipo: 'suma', items: ['1', '2', '4', '3'] }])
  })

  it('reports every matching run when several exist', () => {
    const r = sumaCoincideConItems({
      montoDeclarado: 10,
      items: [
        { numeracion: 'a', monto: 4 },
        { numeracion: 'b', monto: 6 },
        { numeracion: 'c', monto: 10 },
      ],
    })
    expect(r.coincidencias.map((c) => c.items)).toEqual([['a', 'b'], ['c']])
  })

  it('an amount that matches nothing reports no coincidence', () => {
    expect(sumaCoincideConItems({ montoDeclarado: 1, items })).toEqual({
      coincide: false,
      coincidencias: [],
    })
  })

  it('no items never matches', () => {
    expect(sumaCoincideConItems({ montoDeclarado: 0, items: [] })).toEqual({
      coincide: false,
      coincidencias: [],
    })
  })
})
