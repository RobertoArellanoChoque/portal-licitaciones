import { describe, expect, it } from 'vitest'
import { aCentavos, deCentavos, redondearMonto, sumarMontos } from './dinero'

describe('dinero (integer cents)', () => {
  it('a naive float sum drifts depending on the order, which is why integer cents are used', () => {
    // Same four amounts as the Hito 1 items, added in a different order.
    const naive = 17791.12 + 133249.95 + 287985.83 + 28761.84
    expect(naive).not.toBe(467788.74)
    expect(naive).toBe(467788.74000000005)
  })

  it('sumarMontos is exact in every one of the 24 orders of the Hito 1 items', () => {
    const permutaciones = (xs: number[]): number[][] =>
      xs.length < 2
        ? [xs]
        : xs.flatMap((x, i) =>
            permutaciones([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]),
          )
    const todas = permutaciones([17791.12, 133249.95, 28761.84, 287985.83])
    expect(todas).toHaveLength(24)
    for (const orden of todas) {
      expect(sumarMontos(orden)).toBe(467788.74)
    }
  })

  it('sumarMontos adds the Hito 1 items to exactly 467.788,74', () => {
    expect(sumarMontos([17791.12, 133249.95, 28761.84, 287985.83])).toBe(467788.74)
  })

  it('aCentavos converts to integer cents without float noise', () => {
    expect(aCentavos(17791.12)).toBe(1779112)
    expect(aCentavos(22827.97)).toBe(2282797)
    expect(Number.isInteger(aCentavos(287985.83))).toBe(true)
  })

  it('deCentavos is the inverse of aCentavos', () => {
    expect(deCentavos(46778874)).toBe(467788.74)
    expect(deCentavos(aCentavos(1940377.12))).toBe(1940377.12)
  })

  it('redondearMonto rounds to 2 decimals', () => {
    expect(redondearMonto(22827.9661)).toBe(22827.97)
    expect(redondearMonto(10)).toBe(10)
  })

  it('sumarMontos of nothing is 0', () => {
    expect(sumarMontos([])).toBe(0)
  })
})
