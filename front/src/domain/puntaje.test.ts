import { describe, expect, it } from 'vitest'
import {
  alcanzaMinimoTecnico,
  puntajeDeCriterio,
  puntajeTotalC2,
  type RangoPuntaje,
} from './puntaje'

// Real C-2 table, "experiencia general de la empresa": values are multiples of the
// referential price. Ordered from the highest range down.
const EXPERIENCIA_GENERAL: RangoPuntaje[] = [
  { desde: 10, puntos: 5 },
  { desde: 4, hasta: 9, puntos: 3 },
  { desde: 3, hasta: 3, puntos: 1 },
]

// Real C-2 table, "mejoras". Documented gap: 4 mejoras is covered by no range.
const MEJORAS: RangoPuntaje[] = [
  { desde: 5, puntos: 4 },
  { desde: 2, hasta: 3, puntos: 3 },
  { desde: 1, hasta: 1, puntos: 2 },
]

const puntos = (rangos: RangoPuntaje[], valor: number) => puntajeDeCriterio({ rangos, valor })

describe('puntajeDeCriterio: experiencia general', () => {
  it('>=10x the referential price is 5 points', () => {
    expect(puntos(EXPERIENCIA_GENERAL, 10)).toMatchObject({ tipo: 'puntos', puntos: 5 })
    expect(puntos(EXPERIENCIA_GENERAL, 25)).toMatchObject({ tipo: 'puntos', puntos: 5 })
  })

  it('4 to 9x is 3 points, inclusive at both ends', () => {
    expect(puntos(EXPERIENCIA_GENERAL, 4)).toMatchObject({ tipo: 'puntos', puntos: 3 })
    expect(puntos(EXPERIENCIA_GENERAL, 7)).toMatchObject({ tipo: 'puntos', puntos: 3 })
    expect(puntos(EXPERIENCIA_GENERAL, 9)).toMatchObject({ tipo: 'puntos', puntos: 3 })
  })

  it('3x is 1 point', () => {
    expect(puntos(EXPERIENCIA_GENERAL, 3)).toMatchObject({ tipo: 'puntos', puntos: 1 })
  })

  it('returns the range that matched', () => {
    expect(puntos(EXPERIENCIA_GENERAL, 7)).toEqual({
      tipo: 'puntos',
      puntos: 3,
      rango: { desde: 4, hasta: 9, puntos: 3 },
    })
  })

  it('a value below the lowest range is flagged, not scored 0', () => {
    expect(puntos(EXPERIENCIA_GENERAL, 2)).toMatchObject({ tipo: 'sin_rango_definido', valor: 2 })
  })

  it('a value between two ranges (9,5x) is flagged, not guessed', () => {
    expect(puntos(EXPERIENCIA_GENERAL, 9.5)).toMatchObject({ tipo: 'sin_rango_definido' })
  })
})

describe('puntajeDeCriterio: mejoras (documented gap)', () => {
  it('>=5 mejoras is 4 points, 2-3 is 3 points, 1 is 2 points', () => {
    expect(puntos(MEJORAS, 5)).toMatchObject({ tipo: 'puntos', puntos: 4 })
    expect(puntos(MEJORAS, 8)).toMatchObject({ tipo: 'puntos', puntos: 4 })
    expect(puntos(MEJORAS, 2)).toMatchObject({ tipo: 'puntos', puntos: 3 })
    expect(puntos(MEJORAS, 3)).toMatchObject({ tipo: 'puntos', puntos: 3 })
    expect(puntos(MEJORAS, 1)).toMatchObject({ tipo: 'puntos', puntos: 2 })
  })

  it('4 mejoras returns a flagged "sin rango definido", never 0 and never a guess', () => {
    const r = puntos(MEJORAS, 4)
    expect(r).toEqual({
      tipo: 'sin_rango_definido',
      valor: 4,
      mensaje: 'El valor 4 no está cubierto por ningún rango de la tabla; no se asigna puntaje.',
    })
    expect(r).not.toHaveProperty('puntos')
  })
})

describe('puntajeDeCriterio: ordering', () => {
  it('with overlapping ranges the first match in order wins', () => {
    const rangos: RangoPuntaje[] = [
      { desde: 5, puntos: 9 },
      { desde: 1, puntos: 1 },
    ]
    expect(puntos(rangos, 6)).toMatchObject({ puntos: 9 })
    expect(puntos(rangos, 2)).toMatchObject({ puntos: 1 })
  })

  it('no ranges at all is flagged', () => {
    expect(puntos([], 3)).toMatchObject({ tipo: 'sin_rango_definido' })
  })
})

describe('puntajeTotalC2', () => {
  it('sums self-assessed points and reports the gap to the 30-point maximum', () => {
    const r = puntajeTotalC2({
      criterios: [
        { nombre: 'Experiencia general', puntos: 5 },
        { nombre: 'Experiencia específica', puntos: 8 },
        { nombre: 'Mejoras', puntos: 3 },
      ],
    })
    expect(r).toEqual({
      total: 16,
      maximo: 30,
      faltante: 14,
      completo: true,
      sinRango: [],
      excedeMaximo: false,
    })
  })

  it('a full 30 has no gap', () => {
    const r = puntajeTotalC2({ criterios: [{ nombre: 'Todo', puntos: 30 }] })
    expect(r).toMatchObject({ total: 30, faltante: 0, excedeMaximo: false })
  })

  it('flags a total over 30 instead of hiding it', () => {
    const r = puntajeTotalC2({ criterios: [{ nombre: 'Todo', puntos: 31 }] })
    expect(r).toMatchObject({ total: 31, faltante: -1, excedeMaximo: true })
  })

  it('accepts puntajeDeCriterio results and carries a sin-rango criterion as incomplete', () => {
    const r = puntajeTotalC2({
      criterios: [
        { nombre: 'Experiencia general', puntos: puntos(EXPERIENCIA_GENERAL, 10) },
        { nombre: 'Mejoras', puntos: puntos(MEJORAS, 4) },
      ],
    })
    expect(r).toMatchObject({ total: 5, completo: false, sinRango: ['Mejoras'] })
    // The gap is measured on what is known, it is not silently completed.
    expect(r.faltante).toBe(25)
  })

  it('a criterion not yet assessed (null) is incomplete, not 0', () => {
    const r = puntajeTotalC2({
      criterios: [
        { nombre: 'A', puntos: 4 },
        { nombre: 'B', puntos: null },
      ],
    })
    expect(r).toMatchObject({ total: 4, completo: false, sinRango: ['B'] })
  })

  it('sums fractional points without float drift', () => {
    const r = puntajeTotalC2({
      criterios: [
        { nombre: 'A', puntos: 0.1 },
        { nombre: 'B', puntos: 0.2 },
      ],
    })
    expect(r.total).toBe(0.3)
  })
})

describe('alcanzaMinimoTecnico', () => {
  it('under 70 points disqualifies', () => {
    expect(alcanzaMinimoTecnico({ puntajeTecnico: 69 })).toEqual({
      alcanza: false,
      minimo: 70,
      faltante: 1,
    })
    expect(alcanzaMinimoTecnico({ puntajeTecnico: 69.99 }).alcanza).toBe(false)
  })

  it('exactly 70 points passes', () => {
    expect(alcanzaMinimoTecnico({ puntajeTecnico: 70 })).toEqual({
      alcanza: true,
      minimo: 70,
      faltante: 0,
    })
  })

  it('more than 70 passes', () => {
    expect(alcanzaMinimoTecnico({ puntajeTecnico: 92.5 }).alcanza).toBe(true)
  })
})
