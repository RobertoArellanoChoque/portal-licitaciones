// Date rendering for deadlines (S7). Every instant is shown in Bolivia time
// (America/La_Paz), never in the host timezone, and the zone is stated in the
// output so the text cannot be misread.
//
// Never use toLocaleString / toLocaleDateString / String(date) to show a
// plazo: they read the host timezone and would show 09:00 for an 08:00
// meeting on a UTC-3 machine.

export const ZONA_BOLIVIA = 'America/La_Paz'

/** Zone suffix appended to every date-and-time string. Bolivia has no DST. */
export const ETIQUETA_ZONA_BOLIVIA = 'hora de Bolivia, UTC-4'

export type InstanteEntrada = Date | string

export interface OpcionesFormatoBolivia {
  /**
   * When false the time portion is a placeholder (day-only milestones) and
   * only the date is rendered. Defaults to true.
   */
  tieneHoraDefinida?: boolean
}

type PartesFecha = Record<'day' | 'month' | 'year' | 'hour' | 'minute', string>

function partesEnBolivia(instante: InstanteEntrada): PartesFecha {
  const fecha = instante instanceof Date ? instante : new Date(instante)
  // Built on every call on purpose: the zone is explicit, so nothing here may
  // depend on (or cache) the host timezone.
  const formateador = new Intl.DateTimeFormat('es-BO', {
    timeZone: ZONA_BOLIVIA,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  // Throws RangeError on an invalid Date: better than rendering a made-up day.
  const partes = formateador.formatToParts(fecha)
  const buscar = (tipo: keyof PartesFecha) => partes.find((p) => p.type === tipo)?.value ?? ''
  return {
    day: buscar('day'),
    month: buscar('month'),
    year: buscar('year'),
    hour: buscar('hour'),
    minute: buscar('minute'),
  }
}

/** Renders only the Bolivian calendar day: `01/12/2026`. */
export function formatearFechaEnBolivia(instante: InstanteEntrada): string {
  const p = partesEnBolivia(instante)
  return `${p.day}/${p.month}/${p.year}`
}

/**
 * Renders an instant in Bolivia time with the zone stated:
 * `01/12/2026 08:00 (hora de Bolivia, UTC-4)`.
 * With `tieneHoraDefinida: false` it renders only `01/12/2026`.
 */
export function formatearEnBolivia(
  instante: InstanteEntrada,
  opciones: OpcionesFormatoBolivia = {},
): string {
  const { tieneHoraDefinida = true } = opciones
  const p = partesEnBolivia(instante)
  const fecha = `${p.day}/${p.month}/${p.year}`
  if (!tieneHoraDefinida) return fecha
  return `${fecha} ${p.hour}:${p.minute} (${ETIQUETA_ZONA_BOLIVIA})`
}

/**
 * Renders a calendar day stored as `date` ('YYYY-MM-DD', no time, no zone) as
 * `26/11/2026`. Pure text: it must not go through `Date`, which would read the
 * day as UTC midnight and show the previous day in Bolivia.
 */
export function formatearDiaCalendario(dia: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dia)
  if (!m) throw new RangeError(`Día no válido (se esperaba AAAA-MM-DD): "${dia}"`)
  return `${m[3]}/${m[2]}/${m[1]}`
}
