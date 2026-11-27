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

// ---------------------------------------------------------------------------
// Money display. Amounts arrive from Postgres `numeric` as strings ("2282796.61")
// and are formatted as text with BigInt arithmetic: no float ever touches a
// displayed amount. Kept next to the date helpers because both are display-only
// formatting shared by the licitaciones routes.
// ---------------------------------------------------------------------------

const DECIMAL = /^(-?)(\d+)(?:\.(\d+))?$/

/** Splits a decimal string into sign, integer digits and fraction digits. */
function descomponerDecimal(texto: string, maxDecimales: number) {
  const m = DECIMAL.exec(texto)
  if (!m) throw new RangeError(`Importe no válido: "${texto}"`)
  const [, signo, entero, fraccion = ''] = m
  if (fraccion.length > maxDecimales) {
    throw new RangeError(`Importe con más de ${maxDecimales} decimales: "${texto}"`)
  }
  return { negativo: signo === '-', entero, fraccion: fraccion.padEnd(maxDecimales, '0') }
}

/** `centavos` (integer, may be negative) -> "1234567.89". */
function centavosATexto(centavos: bigint): string {
  const negativo = centavos < 0n
  const digitos = (negativo ? -centavos : centavos).toString().padStart(3, '0')
  const texto = `${digitos.slice(0, -2)}.${digitos.slice(-2)}`
  return negativo ? `-${texto}` : texto
}

/** Formats a `numeric` string as Bolivian currency: "Bs 2.282.796,61". */
export function formatearBs(monto: string): string {
  const { negativo, entero, fraccion } = descomponerDecimal(monto, 2)
  const miles = entero.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `Bs ${negativo ? '-' : ''}${miles},${fraccion}`
}

/**
 * `porcentaje`% of `monto`, rounded half up to the cent, as a `numeric`-style
 * string ("1940377.12"). `porcentaje` is a percentage such as "85.0000".
 */
export function calcularPorcentajeDeMonto(monto: string, porcentaje: string): string {
  const m = descomponerDecimal(monto, 2)
  const p = descomponerDecimal(porcentaje, 4)
  const centavos = BigInt(`${m.negativo ? '-' : ''}${m.entero}${m.fraccion}`)
  const pct4 = BigInt(`${p.negativo ? '-' : ''}${p.entero}${p.fraccion}`)
  // cents * (pct4 / 10^4) / 100, rounded half away from zero.
  const divisor = 1_000_000n
  const producto = centavos * pct4
  const mitad = divisor / 2n
  const resultado =
    producto >= 0n ? (producto + mitad) / divisor : -((-producto + mitad) / divisor)
  return centavosATexto(resultado)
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
