import { describe, expect, it } from 'vitest'
import {
  calcularGarantia,
  calcularGarantiaAdicional,
  umbralGarantiaAdicional,
  validarGarantia,
} from './garantias'

const PRECIO_REFERENCIAL = 2282796.61
const SERIEDAD = 22827.97

const validar = (over: Partial<Parameters<typeof validarGarantia>[0]> = {}) =>
  validarGarantia({
    montoRequerido: SERIEDAD,
    montoEmitido: SERIEDAD,
    diasRequeridos: 90,
    diasEmitidos: 90,
    ...over,
  })

describe('validarGarantia: monto (tolerance 0,1%, short only)', () => {
  it('Bs 22.827,97 required vs Bs 22.827,97 emitted is valid', () => {
    expect(validar()).toEqual({ valida: true, errores: [] })
  })

  it('short by exactly 0,1% is valid (inclusive tolerance)', () => {
    // 0,1% of 100.000,00 is exactly 100,00
    const r = validar({ montoRequerido: 100000, montoEmitido: 99900 })
    expect(r).toEqual({ valida: true, errores: [] })
  })

  it('short by one cent more than 0,1% is invalid', () => {
    const r = validar({ montoRequerido: 100000, montoEmitido: 99899.99 })
    expect(r.valida).toBe(false)
  })

  it('short by 0,11% is invalid and the error names the rule and the shortfall', () => {
    const r = validar({ montoRequerido: 100000, montoEmitido: 99890 })
    expect(r.valida).toBe(false)
    expect(r.errores).toEqual([
      {
        regla: 'monto_insuficiente',
        subsanable: false,
        faltante: 110,
        porcentajeFaltante: 0.11,
        tolerancia: 100,
        mensaje:
          'Monto emitido corto por Bs 110,00 (0,11%); la tolerancia máxima es 0,1% (Bs 100,00). Error no subsanable.',
      },
    ])
  })

  it('pins the real seriedad boundary: Bs 22,82 short is valid, Bs 22,83 short is not', () => {
    expect(validar({ montoEmitido: 22805.15 }).valida).toBe(true) // 22.827,97 - 22,82
    expect(validar({ montoEmitido: 22805.14 }).valida).toBe(false) // 22.827,97 - 22,83
  })

  it('emitting more than required is valid', () => {
    expect(validar({ montoEmitido: SERIEDAD * 2 })).toEqual({ valida: true, errores: [] })
  })
})

describe('validarGarantia: vigencia (tolerance 2 calendar days, short only)', () => {
  it('90 days required vs 88 emitted is valid (exactly 2 days short)', () => {
    expect(validar({ diasEmitidos: 88 })).toEqual({ valida: true, errores: [] })
  })

  it('90 days required vs 87 emitted is invalid and names the rule and the shortfall', () => {
    const r = validar({ diasEmitidos: 87 })
    expect(r.valida).toBe(false)
    expect(r.errores).toEqual([
      {
        regla: 'vigencia_insuficiente',
        subsanable: false,
        faltante: 3,
        tolerancia: 2,
        mensaje:
          'Vigencia emitida corta por 3 días calendario; la tolerancia máxima es 2 días. Error no subsanable.',
      },
    ])
  })

  it('emitting a longer validity is valid', () => {
    expect(validar({ diasEmitidos: 120 })).toEqual({ valida: true, errores: [] })
  })

  it('a longer validity does not compensate a short amount', () => {
    const r = validar({ montoEmitido: 100, diasEmitidos: 365 })
    expect(r.errores.map((e) => e.regla)).toEqual(['monto_insuficiente'])
  })
})

describe('validarGarantia: both rules', () => {
  it('reports both errors when amount and validity are out of tolerance', () => {
    const r = validar({ montoEmitido: 1000, diasEmitidos: 10 })
    expect(r.valida).toBe(false)
    expect(r.errores.map((e) => e.regla)).toEqual(['monto_insuficiente', 'vigencia_insuficiente'])
  })

  it('an over amount with a short validity only fails on validity', () => {
    const r = validar({ montoEmitido: SERIEDAD * 3, diasEmitidos: 80 })
    expect(r.errores.map((e) => e.regla)).toEqual(['vigencia_insuficiente'])
  })
})

describe('calcularGarantia', () => {
  it('seriedad 1% of the referential price is Bs 22.827,97', () => {
    expect(calcularGarantia({ base: PRECIO_REFERENCIAL, porcentaje: 1 })).toBe(22827.97)
  })

  it('rounds to 2 decimals (cumplimiento 7%)', () => {
    // 7% of 2.282.796,61 = 159.795,7627
    expect(calcularGarantia({ base: PRECIO_REFERENCIAL, porcentaje: 7 })).toBe(159795.76)
  })

  it('100% returns the base unchanged', () => {
    expect(calcularGarantia({ base: 12345.67, porcentaje: 100 })).toBe(12345.67)
  })
})

describe('garantía adicional (offer below 85% of the referential price)', () => {
  it('the 85% threshold of Bs 2.282.796,61 is Bs 1.940.377,12', () => {
    expect(umbralGarantiaAdicional({ precioReferencial: PRECIO_REFERENCIAL })).toBe(1940377.12)
  })

  it('an offer of Bs 1.900.000,00 yields Bs 40.377,12', () => {
    expect(
      calcularGarantiaAdicional({ precioReferencial: PRECIO_REFERENCIAL, montoOferta: 1900000 }),
    ).toBe(40377.12)
  })

  it('an offer above the threshold yields 0', () => {
    expect(
      calcularGarantiaAdicional({ precioReferencial: PRECIO_REFERENCIAL, montoOferta: 2000000 }),
    ).toBe(0)
  })

  it('an offer exactly at the threshold yields 0', () => {
    expect(
      calcularGarantiaAdicional({ precioReferencial: PRECIO_REFERENCIAL, montoOferta: 1940377.12 }),
    ).toBe(0)
  })
})
