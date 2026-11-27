import { afterEach, describe, expect, it } from 'vitest'
import {
  calcularPorcentajeDeMonto,
  formatearBs,
  formatearDiaCalendario,
  formatearEnBolivia,
  formatearFechaEnBolivia,
} from './fecha'

// S7: every deadline is shown in Bolivia time, whatever the host timezone is.
// The user's machine is in America/Argentina/Buenos_Aires (UTC-3), where a
// default toLocaleString() would show 09:00 for the 08:00 mandatory inspection.

const ORIGINAL_TZ = process.env.TZ

afterEach(() => {
  if (ORIGINAL_TZ === undefined) delete process.env.TZ
  else process.env.TZ = ORIGINAL_TZ
})

// Host offset (minutes west of UTC, as Date#getTimezoneOffset reports it) in
// December. Used to prove the TZ switch really reached the runtime: ICU may
// canonicalise zone names, so the offset is the reliable witness.
const OFFSET_ESPERADO_EN_DICIEMBRE: Record<string, number> = {
  'America/Argentina/Buenos_Aires': 180,
  UTC: 0,
  'America/La_Paz': 240,
  'Asia/Tokyo': -540,
  'America/Los_Angeles': 480,
}

/** Switches the host timezone and proves the switch really took effect. */
function conHuesoDelServidor(tz: string) {
  process.env.TZ = tz
  expect(new Date('2026-12-01T12:00:00Z').getTimezoneOffset()).toBe(OFFSET_ESPERADO_EN_DICIEMBRE[tz])
}

// Real schedule entries of the LPN N° 011/2026.
const INSPECCION_PREVIA = '2026-12-01T12:00:00Z' // 08:00 in Tarija
const CONSULTAS_ESCRITAS = '2026-12-02T22:00:00Z' // 18:00 in Tarija

const HUESOS = [
  'America/Argentina/Buenos_Aires', // UTC-3: the user's machine
  'UTC',
  'America/La_Paz',
  'Asia/Tokyo', // UTC+9: the date can flip too, not only the hour
  'America/Los_Angeles',
] as const

describe('formatearEnBolivia', () => {
  it.each(HUESOS)('inspeccion previa renders 01/12/2026 08:00 when the host is %s', (tz) => {
    conHuesoDelServidor(tz)
    expect(formatearEnBolivia(INSPECCION_PREVIA)).toBe('01/12/2026 08:00 (hora de Bolivia, UTC-4)')
  })

  it.each(HUESOS)('consultas escritas renders 02/12/2026 18:00 when the host is %s', (tz) => {
    conHuesoDelServidor(tz)
    expect(formatearEnBolivia(CONSULTAS_ESCRITAS)).toBe(
      '02/12/2026 18:00 (hora de Bolivia, UTC-4)',
    )
  })

  it('never shows 09:00 for the inspection under the Buenos Aires host (the S7 bug)', () => {
    conHuesoDelServidor('America/Argentina/Buenos_Aires')
    const texto = formatearEnBolivia(INSPECCION_PREVIA)
    expect(texto).not.toContain('09:00')
    expect(texto).toContain('08:00')
  })

  it('accepts a Date and an ISO string and gives the same result', () => {
    conHuesoDelServidor('America/Argentina/Buenos_Aires')
    expect(formatearEnBolivia(new Date(INSPECCION_PREVIA))).toBe(
      formatearEnBolivia(INSPECCION_PREVIA),
    )
  })

  it('uses the Bolivia calendar day at the day boundary (03:59Z is still the day before)', () => {
    conHuesoDelServidor('UTC')
    expect(formatearEnBolivia('2026-12-02T03:59:00Z')).toBe(
      '01/12/2026 23:59 (hora de Bolivia, UTC-4)',
    )
    expect(formatearEnBolivia('2026-12-02T04:00:00Z')).toBe(
      '02/12/2026 00:00 (hora de Bolivia, UTC-4)',
    )
  })

  it('states the zone explicitly so it cannot be misread', () => {
    expect(formatearEnBolivia(INSPECCION_PREVIA)).toMatch(/hora de Bolivia/)
    expect(formatearEnBolivia(INSPECCION_PREVIA)).toMatch(/UTC-4/)
  })

  it('renders only the date when tieneHoraDefinida is false', () => {
    conHuesoDelServidor('America/Argentina/Buenos_Aires')
    expect(formatearEnBolivia(INSPECCION_PREVIA, { tieneHoraDefinida: false })).toBe('01/12/2026')
  })

  it('throws on an invalid instant instead of rendering a made-up date', () => {
    expect(() => formatearEnBolivia('not a date')).toThrow(RangeError)
  })
})

describe('formatearFechaEnBolivia', () => {
  it.each(HUESOS)('renders 01/12/2026 with no hour when the host is %s', (tz) => {
    conHuesoDelServidor(tz)
    expect(formatearFechaEnBolivia(INSPECCION_PREVIA)).toBe('01/12/2026')
  })

  it('resolves the calendar day in Bolivia, not in the host', () => {
    conHuesoDelServidor('Asia/Tokyo')
    // 2026-12-02T02:00Z is 01/12 22:00 in Bolivia but 02/12 11:00 in Tokyo.
    expect(formatearFechaEnBolivia('2026-12-02T02:00:00Z')).toBe('01/12/2026')
  })
})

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

// A `date` column (no time, no zone) arrives as 'YYYY-MM-DD'. Going through
// `new Date('2026-11-26')` would read it as UTC midnight and show 25/11 in
// Bolivia, so it is reformatted as text instead.
describe('formatearDiaCalendario', () => {
  it.each(HUESOS)('renders 2026-11-26 as 26/11/2026 when the host is %s', (tz) => {
    conHuesoDelServidor(tz)
    expect(formatearDiaCalendario('2026-11-26')).toBe('26/11/2026')
  })

  it('rejects anything that is not YYYY-MM-DD', () => {
    expect(() => formatearDiaCalendario('26/11/2026')).toThrow(RangeError)
    expect(() => formatearDiaCalendario('2026-11-26T00:00:00Z')).toThrow(RangeError)
  })
})
