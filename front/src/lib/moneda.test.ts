import { describe, expect, it } from 'vitest'
import { calcularPorcentajeDeMonto, formatearBs } from './moneda'

// Money comes from Postgres `numeric` as a string. It is formatted as text:
// no float may touch a displayed amount.
describe('formatearBs', () => {
  it('formats the real reference price with thousands separator and 2 decimals', () => {
    expect(formatearBs('2282796.61')).toBe('Bs 2.282.796,61')
  })

  it.each([
    ['1000', 'Bs 1.000,00'],
    ['0.5', 'Bs 0,50'],
    ['0', 'Bs 0,00'],
    ['999.99', 'Bs 999,99'],
    ['1000000.00', 'Bs 1.000.000,00'],
    ['-1234.5', 'Bs -1.234,50'],
  ])('formats %s as %s', (entrada, esperado) => {
    expect(formatearBs(entrada)).toBe(esperado)
  })

  it('keeps every digit beyond float precision (proves no parseFloat)', () => {
    // 2^53 + 1 is not representable as a double; text formatting keeps it.
    expect(formatearBs('9007199254740993.01')).toBe('Bs 9.007.199.254.740.993,01')
  })

  it('rejects text that is not a decimal amount', () => {
    expect(() => formatearBs('abc')).toThrow(RangeError)
    expect(() => formatearBs('')).toThrow(RangeError)
    expect(() => formatearBs('1,5')).toThrow(RangeError)
  })

  it('rejects more than 2 decimals instead of silently rounding money', () => {
    expect(() => formatearBs('1.005')).toThrow(RangeError)
  })
})

describe('calcularPorcentajeDeMonto', () => {
  it('85% of the real reference price is Bs 1.940.377,12', () => {
    const umbral = calcularPorcentajeDeMonto('2282796.61', '85.0000')
    expect(umbral).toBe('1940377.12')
    expect(formatearBs(umbral)).toBe('Bs 1.940.377,12')
  })

  it('rounds half up on the cent', () => {
    expect(calcularPorcentajeDeMonto('0.05', '50')).toBe('0.03')
    expect(calcularPorcentajeDeMonto('0.04', '50')).toBe('0.02')
  })

  it('computes exact values and keeps 2 decimals', () => {
    expect(calcularPorcentajeDeMonto('100.00', '85')).toBe('85.00')
    expect(calcularPorcentajeDeMonto('2282796.61', '1')).toBe('22827.97')
  })

  it('rejects non-numeric input', () => {
    expect(() => calcularPorcentajeDeMonto('x', '85')).toThrow(RangeError)
    expect(() => calcularPorcentajeDeMonto('100.00', 'y')).toThrow(RangeError)
  })
})
