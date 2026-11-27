// Deadline (plazo) status. Pure: the current instant is always a parameter.

/** Mirrors the stored estado_plazo values; kept here so the domain stays db-free. */
export type EstadoPlazo = 'pendiente' | 'cumplido' | 'omitido' | 'vencido' | 'no_aplica'

export type UrgenciaPlazo = 'vencido' | 'hoy' | 'critico' | 'proximo' | 'holgado'

export type ResultadoPlazo =
  /** The plazo is no longer open (done, skipped, expired, n/a): no urgency applies. */
  | { tipo: 'cerrado'; estado: Exclude<EstadoPlazo, 'pendiente'> }
  | {
      tipo: 'abierto'
      urgencia: UrgenciaPlazo
      /** Calendar days (Bolivia time) until the deadline; negative once past. */
      diasRestantes: number
      /** Whole hours left, only present while the deadline is under 24h away. */
      horasRestantes?: number
    }

/** Bolivia is UTC-4 all year (no daylight saving). */
const OFFSET_BOLIVIA_MINUTOS = -4 * 60
const MS_POR_HORA = 60 * 60 * 1000
const MS_POR_DIA = 24 * MS_POR_HORA

/** Index of the calendar day an instant falls on, in the given fixed offset. */
function diaCalendario(instante: Date, offsetMinutos: number): number {
  return Math.floor((instante.getTime() + offsetMinutos * 60 * 1000) / MS_POR_DIA)
}

function urgenciaPorDias(diasRestantes: number): Exclude<UrgenciaPlazo, 'vencido'> {
  if (diasRestantes === 0) return 'hoy'
  if (diasRestantes <= 2) return 'critico'
  if (diasRestantes <= 7) return 'proximo'
  return 'holgado'
}

export function estadoDePlazo(params: {
  fechaHora: Date
  ahora: Date
  estado: EstadoPlazo
  /** Minutes east of UTC used to decide calendar days. Defaults to Bolivia (-240). */
  offsetMinutos?: number
}): ResultadoPlazo {
  const { fechaHora, ahora, estado, offsetMinutos = OFFSET_BOLIVIA_MINUTOS } = params

  if (estado !== 'pendiente') return { tipo: 'cerrado', estado }

  const diasRestantes =
    diaCalendario(fechaHora, offsetMinutos) - diaCalendario(ahora, offsetMinutos)
  const msRestantes = fechaHora.getTime() - ahora.getTime()

  // Passed means strictly after the deadline instant; a deadline later today is 'hoy'.
  if (msRestantes < 0) return { tipo: 'abierto', urgencia: 'vencido', diasRestantes }

  const resultado: ResultadoPlazo = {
    tipo: 'abierto',
    urgencia: urgenciaPorDias(diasRestantes),
    diasRestantes,
  }
  if (msRestantes < MS_POR_DIA) {
    resultado.horasRestantes = Math.floor(msRestantes / MS_POR_HORA)
  }
  return resultado
}
