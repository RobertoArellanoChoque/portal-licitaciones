import { describe, expect, it, vi } from 'vitest'
import { estadoDePlazo } from './plazos'

// All instants are written in Bolivia time (UTC-4, no DST).
const d = (iso: string) => new Date(`${iso}-04:00`)

// Real data from the LPN N° 011/2026 schedule.
const consultasEscritas = d('2026-12-02T18:00:00')
const inspeccionPrevia = d('2026-12-01T08:00:00')

const estadoAbierto = (fechaHora: Date, ahora: Date) =>
  estadoDePlazo({ fechaHora, ahora, estado: 'pendiente' })

describe('estadoDePlazo: real schedule', () => {
  const hoy = d('2026-11-27T10:00:00')

  it('consultas escritas (02/12 18:00) from 27/11 is 5 days away: proximo', () => {
    expect(estadoAbierto(consultasEscritas, hoy)).toEqual({
      tipo: 'abierto',
      urgencia: 'proximo',
      diasRestantes: 5,
    })
  })

  it('inspeccion previa (01/12 08:00) from 27/11 is 4 days away: proximo', () => {
    expect(estadoAbierto(inspeccionPrevia, hoy)).toEqual({
      tipo: 'abierto',
      urgencia: 'proximo',
      diasRestantes: 4,
    })
  })

  it('inspeccion previa becomes critico the day before and hoy on the day', () => {
    expect(estadoAbierto(inspeccionPrevia, d('2026-11-30T09:00:00'))).toMatchObject({
      urgencia: 'critico',
      diasRestantes: 1,
    })
    expect(estadoAbierto(inspeccionPrevia, d('2026-12-01T07:00:00'))).toEqual({
      tipo: 'abierto',
      urgencia: 'hoy',
      diasRestantes: 0,
      horasRestantes: 1,
    })
  })
})

describe('estadoDePlazo: hoy vs vencido', () => {
  it('a deadline later today is hoy, not vencido', () => {
    expect(
      estadoAbierto(d('2026-12-02T18:00:00'), d('2026-12-02T10:00:00')),
    ).toEqual({ tipo: 'abierto', urgencia: 'hoy', diasRestantes: 0, horasRestantes: 8 })
  })

  it('a deadline exactly now is still hoy with 0 hours left', () => {
    expect(estadoAbierto(consultasEscritas, consultasEscritas)).toEqual({
      tipo: 'abierto',
      urgencia: 'hoy',
      diasRestantes: 0,
      horasRestantes: 0,
    })
  })

  it('a deadline that passed earlier today is vencido', () => {
    expect(
      estadoAbierto(d('2026-12-02T18:00:00'), d('2026-12-02T19:00:00')),
    ).toEqual({ tipo: 'abierto', urgencia: 'vencido', diasRestantes: 0 })
  })

  it('a deadline that passed on a previous day is vencido with negative diasRestantes', () => {
    expect(
      estadoAbierto(d('2026-12-02T18:00:00'), d('2026-12-03T09:00:00')),
    ).toEqual({ tipo: 'abierto', urgencia: 'vencido', diasRestantes: -1 })
    expect(
      estadoAbierto(d('2026-12-02T18:00:00'), d('2026-12-07T09:00:00')),
    ).toEqual({ tipo: 'abierto', urgencia: 'vencido', diasRestantes: -5 })
  })
})

describe('estadoDePlazo: calendar days, not 24h blocks', () => {
  it('counts calendar days: 2 hours apart across midnight is 1 day', () => {
    expect(
      estadoAbierto(d('2026-11-28T01:00:00'), d('2026-11-27T23:00:00')),
    ).toMatchObject({ urgencia: 'critico', diasRestantes: 1, horasRestantes: 2 })
  })

  it('a deadline from yesterday 23:00 seen at 01:00 is -1 day', () => {
    expect(
      estadoAbierto(d('2026-11-26T23:00:00'), d('2026-11-27T01:00:00')),
    ).toEqual({ tipo: 'abierto', urgencia: 'vencido', diasRestantes: -1 })
  })

  it('uses Bolivia calendar days, not UTC days', () => {
    // 19:00 La Paz on 02/12 is already 03/12 in UTC; deadline is 22:00 La Paz.
    const ahora = new Date('2026-12-02T23:00:00Z')
    const fechaHora = new Date('2026-12-03T02:00:00Z')
    expect(estadoAbierto(fechaHora, ahora)).toEqual({
      tipo: 'abierto',
      urgencia: 'hoy',
      diasRestantes: 0,
      horasRestantes: 3,
    })
  })

  it('horasRestantes is present only when less than 24h remain', () => {
    const justUnderDay = estadoAbierto(d('2026-12-02T10:00:00'), d('2026-12-01T10:30:00'))
    expect(justUnderDay).toMatchObject({ urgencia: 'critico', diasRestantes: 1, horasRestantes: 23 })
    const overDay = estadoAbierto(d('2026-12-02T10:00:00'), d('2026-12-01T09:00:00'))
    expect(overDay).not.toHaveProperty('horasRestantes')
  })
})

describe('estadoDePlazo: urgency boundaries', () => {
  const fechaHora = d('2026-12-10T12:00:00')
  const desde = (dia: string) => estadoAbierto(fechaHora, d(`${dia}T09:00:00`))

  it('0 days is hoy', () => {
    expect(desde('2026-12-10')).toMatchObject({ urgencia: 'hoy', diasRestantes: 0 })
  })
  it('1 and 2 days are critico', () => {
    expect(desde('2026-12-09')).toMatchObject({ urgencia: 'critico', diasRestantes: 1 })
    expect(desde('2026-12-08')).toMatchObject({ urgencia: 'critico', diasRestantes: 2 })
  })
  it('3 days is proximo (2/3 boundary)', () => {
    expect(desde('2026-12-07')).toMatchObject({ urgencia: 'proximo', diasRestantes: 3 })
  })
  it('7 days is proximo and 8 days is holgado (7/8 boundary)', () => {
    expect(desde('2026-12-03')).toMatchObject({ urgencia: 'proximo', diasRestantes: 7 })
    expect(desde('2026-12-02')).toMatchObject({ urgencia: 'holgado', diasRestantes: 8 })
  })
  it('far away deadlines stay holgado', () => {
    expect(desde('2026-11-01')).toMatchObject({ urgencia: 'holgado', diasRestantes: 39 })
  })
})

describe('estadoDePlazo: estado of the plazo', () => {
  it.each(['cumplido', 'omitido', 'vencido', 'no_aplica'] as const)(
    'a %s plazo is closed and carries no urgency',
    (estado) => {
      expect(
        estadoDePlazo({ fechaHora: consultasEscritas, ahora: d('2026-11-27T10:00:00'), estado }),
      ).toEqual({ tipo: 'cerrado', estado })
    },
  )

  it('is pure: never reads the system clock', () => {
    const spy = vi.spyOn(Date, 'now')
    estadoAbierto(consultasEscritas, d('2026-11-27T10:00:00'))
    expect(spy).not.toHaveBeenCalled()
    spy.mockRestore()
  })
})
