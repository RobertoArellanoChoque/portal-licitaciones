// Scoring (puntaje) for the C-2 form and the technical minimum. Pure functions.

/** The C-2 form contributes at most 30 points across its 5 criteria. */
export const PUNTAJE_MAXIMO_C2 = 30
/** Under 70 points in the technical evaluation the proposal is disqualified. */
export const MINIMO_TECNICO = 70

/**
 * One row of a scoring table. `desde` is inclusive; `hasta` is inclusive and
 * omitted for open-ended ranges (">= desde"). Values are in the criterion's own
 * unit (e.g. multiples of the referential price, or a count of mejoras).
 */
export interface RangoPuntaje {
  desde: number
  hasta?: number
  puntos: number
}

export type ResultadoCriterio =
  | { tipo: 'puntos'; puntos: number; rango: RangoPuntaje }
  /** The value falls in a hole of the table: neither 0 nor a guess is assigned. */
  | { tipo: 'sin_rango_definido'; valor: number; mensaje: string }

/** Picks the points for `valor`; the first range (in the given order) that contains it wins. */
export function puntajeDeCriterio(params: {
  rangos: readonly RangoPuntaje[]
  valor: number
}): ResultadoCriterio {
  const { rangos, valor } = params
  const rango = rangos.find(
    (r) => valor >= r.desde && (r.hasta === undefined || valor <= r.hasta),
  )
  if (rango) return { tipo: 'puntos', puntos: rango.puntos, rango }
  return {
    tipo: 'sin_rango_definido',
    valor,
    mensaje: `El valor ${valor} no está cubierto por ningún rango de la tabla; no se asigna puntaje.`,
  }
}

/** Removes binary float noise from sums of decimal point values. */
function limpiar(valor: number): number {
  return Math.round(valor * 1e6) / 1e6
}

export interface CriterioAutoevaluado {
  nombre: string
  /** Points, a puntajeDeCriterio result, or null when not assessed yet. */
  puntos: number | ResultadoCriterio | null
}

export interface ResultadoC2 {
  /** Sum of the criteria that have a definite score. */
  total: number
  maximo: number
  /** maximo - total; negative when over the maximum. */
  faltante: number
  /** False when any criterion is unassessed or has no defined range. */
  completo: boolean
  /** Names of criteria that could not be scored (no range or not assessed). */
  sinRango: string[]
  excedeMaximo: boolean
}

export function puntajeTotalC2(params: {
  criterios: readonly CriterioAutoevaluado[]
}): ResultadoC2 {
  let total = 0
  const sinRango: string[] = []

  for (const { nombre, puntos } of params.criterios) {
    if (typeof puntos === 'number') total += puntos
    else if (puntos !== null && puntos.tipo === 'puntos') total += puntos.puntos
    else sinRango.push(nombre)
  }

  total = limpiar(total)
  return {
    total,
    maximo: PUNTAJE_MAXIMO_C2,
    faltante: limpiar(PUNTAJE_MAXIMO_C2 - total),
    completo: sinRango.length === 0,
    sinRango,
    excedeMaximo: total > PUNTAJE_MAXIMO_C2,
  }
}

export function alcanzaMinimoTecnico(params: { puntajeTecnico: number }): {
  alcanza: boolean
  minimo: number
  /** Points missing to reach the minimum; 0 when reached. */
  faltante: number
} {
  const { puntajeTecnico } = params
  return {
    alcanza: puntajeTecnico >= MINIMO_TECNICO,
    minimo: MINIMO_TECNICO,
    faltante: limpiar(Math.max(0, MINIMO_TECNICO - puntajeTecnico)),
  }
}
