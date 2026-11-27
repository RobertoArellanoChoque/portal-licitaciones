import { describe, expect, it } from 'vitest'
import { estadoDePlazo } from '#/domain/plazos'
import { resolverPlazo, textoUrgencia } from './plazo-ui'

// Day-only plazos (tieneHoraDefinida = false) are stored at Bolivia midnight as
// a placeholder: 2026-12-05T04:00:00Z is 05/12/2026 00:00 in Bolivia (UTC-4).
const DIA_SIN_HORA = new Date('2026-12-05T04:00:00Z')

// 11:00 in Bolivia on the same calendar day: the placeholder midnight passed.
const MISMO_DIA_A_LAS_11 = new Date('2026-12-05T15:00:00Z')
// 11:00 in Bolivia the next calendar day.
const DIA_SIGUIENTE = new Date('2026-12-06T15:00:00Z')
// 11:00 in Bolivia the day before the deadline.
const DIA_ANTERIOR = new Date('2026-12-04T15:00:00Z')

describe('resolverPlazo', () => {
  // Why the rule exists: a deadline with no meaningful hour is not overdue
  // merely because its placeholder midnight passed. Until the day ends it is
  // still due "hoy"; the domain alone would call it "vencido" from 00:00.
  it('treats a day-only plazo whose placeholder midnight passed today as hoy, not vencido', () => {
    const plazo = { fechaHora: DIA_SIN_HORA, tieneHoraDefinida: false, estado: 'pendiente' as const }

    // The domain on its own says vencido: this is exactly what the view overrides.
    expect(
      estadoDePlazo({ fechaHora: plazo.fechaHora, ahora: MISMO_DIA_A_LAS_11, estado: 'pendiente' }),
    ).toEqual({ tipo: 'abierto', urgencia: 'vencido', diasRestantes: 0 })

    expect(resolverPlazo(plazo, MISMO_DIA_A_LAS_11)).toEqual({
      tipo: 'abierto',
      urgencia: 'hoy',
      diasRestantes: 0,
    })
  })

  it('renders the overridden day-only plazo as "Hoy" with no hours left', () => {
    const plazo = { fechaHora: DIA_SIN_HORA, tieneHoraDefinida: false, estado: 'pendiente' as const }
    const resultado = resolverPlazo(plazo, MISMO_DIA_A_LAS_11)
    expect(resultado.tipo === 'abierto' && textoUrgencia(resultado)).toBe('Hoy')
  })

  it('keeps a plazo WITH a defined hour vencido once that instant passed', () => {
    const plazo = { fechaHora: DIA_SIN_HORA, tieneHoraDefinida: true, estado: 'pendiente' as const }
    expect(resolverPlazo(plazo, MISMO_DIA_A_LAS_11)).toEqual({
      tipo: 'abierto',
      urgencia: 'vencido',
      diasRestantes: 0,
    })
  })

  it('keeps a day-only plazo vencido once the Bolivian day is over', () => {
    const plazo = { fechaHora: DIA_SIN_HORA, tieneHoraDefinida: false, estado: 'pendiente' as const }
    expect(resolverPlazo(plazo, DIA_SIGUIENTE)).toEqual({
      tipo: 'abierto',
      urgencia: 'vencido',
      diasRestantes: -1,
    })
  })

  it('leaves a day-only plazo that has not started yet exactly as the domain says', () => {
    const plazo = { fechaHora: DIA_SIN_HORA, tieneHoraDefinida: false, estado: 'pendiente' as const }
    expect(resolverPlazo(plazo, DIA_ANTERIOR)).toEqual(
      estadoDePlazo({ fechaHora: plazo.fechaHora, ahora: DIA_ANTERIOR, estado: 'pendiente' }),
    )
  })

  it('returns cerrado for a plazo that is not pendiente, day-only or not', () => {
    const plazo = { fechaHora: DIA_SIN_HORA, tieneHoraDefinida: false, estado: 'cumplido' as const }
    expect(resolverPlazo(plazo, MISMO_DIA_A_LAS_11)).toEqual({ tipo: 'cerrado', estado: 'cumplido' })
  })
})
