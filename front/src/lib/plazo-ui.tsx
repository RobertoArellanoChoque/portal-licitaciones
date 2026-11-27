// Deadline (plazo) presentation shared by the licitaciones views: the urgency
// resolved for a plazo, its badge and its Spanish text. Dates themselves are
// never rendered here; they go through the S7 helpers in `./fecha`.

import { estadoDePlazo } from '#/domain/plazos'
import type { EstadoPlazo, ResultadoPlazo } from '#/domain/plazos'

/** Spanish labels for the plazo states that close a plazo (no urgency applies). */
export const ETIQUETA_ESTADO_PLAZO_CERRADO: Record<string, string> = {
  cumplido: 'Cumplido',
  omitido: 'Omitido',
  vencido: 'Vencido',
  no_aplica: 'No aplica',
}

const ESTILO_URGENCIA: Record<string, string> = {
  vencido: 'border-red-500/50 bg-red-500/15 text-red-800 dark:text-red-300',
  hoy: 'border-red-500/60 bg-red-500/20 text-red-800 dark:text-red-300',
  critico: 'border-orange-500/50 bg-orange-500/15 text-orange-800 dark:text-orange-300',
  proximo: 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300',
  holgado: 'border-emerald-600/40 bg-emerald-600/10 text-emerald-800 dark:text-emerald-300',
}

const ESTILO_CERRADO = 'border-[var(--line)] bg-[var(--chip-bg)] text-[var(--sea-ink-soft)]'

/**
 * Urgency of a plazo, from the domain. A day-only plazo has no real time: once
 * its placeholder instant passed on the same Bolivian day it is still "hoy".
 */
export function resolverPlazo(
  plazo: { fechaHora: Date; tieneHoraDefinida: boolean; estado: EstadoPlazo },
  ahora: Date,
): ResultadoPlazo {
  const r = estadoDePlazo({ fechaHora: plazo.fechaHora, ahora, estado: plazo.estado })
  if (
    !plazo.tieneHoraDefinida &&
    r.tipo === 'abierto' &&
    r.urgencia === 'vencido' &&
    r.diasRestantes === 0
  ) {
    return { tipo: 'abierto', urgencia: 'hoy', diasRestantes: 0 }
  }
  return r
}

export function textoUrgencia(r: ResultadoPlazo & { tipo: 'abierto' }): string {
  const dias = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`
  switch (r.urgencia) {
    case 'vencido':
      return 'Vencido'
    case 'hoy':
      return r.horasRestantes !== undefined ? `Hoy · faltan ${r.horasRestantes} h` : 'Hoy'
    case 'critico':
      return `Crítico · faltan ${dias(r.diasRestantes)}`
    case 'proximo':
      return `Próximo · faltan ${dias(r.diasRestantes)}`
    case 'holgado':
      return `Con holgura · faltan ${dias(r.diasRestantes)}`
  }
}

export function InsigniaUrgencia({ resultado }: { resultado: ResultadoPlazo }) {
  const abierto = resultado.tipo === 'abierto'
  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${
        abierto ? ESTILO_URGENCIA[resultado.urgencia] : ESTILO_CERRADO
      }`}
    >
      {abierto
        ? textoUrgencia(resultado)
        : (ETIQUETA_ESTADO_PLAZO_CERRADO[resultado.estado] ?? resultado.estado)}
    </span>
  )
}
