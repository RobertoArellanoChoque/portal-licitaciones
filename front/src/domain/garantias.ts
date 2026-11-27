// Guarantee (garantía) rules from the DBC. Pure; all money math runs on integer cents.
import { aCentavos, deCentavos } from './dinero'

/** Amount may fall short by at most 0,1% of the required amount (inclusive). */
export const TOLERANCIA_MONTO_PORCENTAJE = 0.1
/** Validity may fall short by at most 2 calendar days (inclusive). */
export const TOLERANCIA_VIGENCIA_DIAS = 2
/** Below this share of the referential price, an additional guarantee is required. */
export const UMBRAL_GARANTIA_ADICIONAL_PORCENTAJE = 85

export type ErrorGarantia =
  | {
      regla: 'monto_insuficiente'
      subsanable: false
      /** Bs missing relative to the required amount. */
      faltante: number
      /** Missing amount as a percentage of the required amount. */
      porcentajeFaltante: number
      /** Largest shortfall in Bs that would still be tolerated. */
      tolerancia: number
      mensaje: string
    }
  | {
      regla: 'vigencia_insuficiente'
      subsanable: false
      /** Calendar days missing relative to the required validity. */
      faltante: number
      /** Largest shortfall in days that would still be tolerated. */
      tolerancia: number
      mensaje: string
    }

export interface ResultadoGarantia {
  valida: boolean
  errores: ErrorGarantia[]
}

/** Formats Bs with es-BO separators: 22.827,97 */
function formatearBs(centavos: number): string {
  const [enteros, decimales] = (centavos / 100).toFixed(2).split('.')
  return `${enteros.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${decimales}`
}

/** Formats a percentage with up to 3 decimals and a comma: 0,11 */
function formatearPorcentaje(valor: number): string {
  return String(Number(valor.toFixed(3))).replace('.', ',')
}

export function validarGarantia(params: {
  montoRequerido: number
  montoEmitido: number
  diasRequeridos: number
  diasEmitidos: number
}): ResultadoGarantia {
  const errores: ErrorGarantia[] = []

  const requeridoC = aCentavos(params.montoRequerido)
  const faltanteC = requeridoC - aCentavos(params.montoEmitido)
  // Exact integer test of faltante > 0,1% of required (avoids float percentages).
  // 0,1% = 1/1000, so faltante * 1000 > requerido.
  if (faltanteC > 0 && faltanteC * 1000 > requeridoC) {
    const porcentajeFaltante = (faltanteC / requeridoC) * 100
    const toleranciaC = Math.floor(requeridoC / 1000)
    errores.push({
      regla: 'monto_insuficiente',
      subsanable: false,
      faltante: deCentavos(faltanteC),
      porcentajeFaltante: Number(porcentajeFaltante.toFixed(3)),
      tolerancia: deCentavos(toleranciaC),
      mensaje:
        `Monto emitido corto por Bs ${formatearBs(faltanteC)} (${formatearPorcentaje(porcentajeFaltante)}%); ` +
        `la tolerancia máxima es ${formatearPorcentaje(TOLERANCIA_MONTO_PORCENTAJE)}% (Bs ${formatearBs(toleranciaC)}). Error no subsanable.`,
    })
  }

  const faltanteDias = params.diasRequeridos - params.diasEmitidos
  if (faltanteDias > TOLERANCIA_VIGENCIA_DIAS) {
    errores.push({
      regla: 'vigencia_insuficiente',
      subsanable: false,
      faltante: faltanteDias,
      tolerancia: TOLERANCIA_VIGENCIA_DIAS,
      mensaje:
        `Vigencia emitida corta por ${faltanteDias} días calendario; ` +
        `la tolerancia máxima es ${TOLERANCIA_VIGENCIA_DIAS} días. Error no subsanable.`,
    })
  }

  return { valida: errores.length === 0, errores }
}

/** Guarantee amount: `porcentaje` is expressed in percent (1 = 1%), rounded to 2 decimals. */
export function calcularGarantia(params: { base: number; porcentaje: number }): number {
  return deCentavos(Math.round((aCentavos(params.base) * params.porcentaje) / 100))
}

/** 85% of the referential price, rounded to 2 decimals. */
export function umbralGarantiaAdicional(params: { precioReferencial: number }): number {
  return calcularGarantia({
    base: params.precioReferencial,
    porcentaje: UMBRAL_GARANTIA_ADICIONAL_PORCENTAJE,
  })
}

/**
 * Additional guarantee: when the awarded offer is below the 85% threshold, it equals
 * the difference between the threshold and the offer; otherwise 0.
 */
export function calcularGarantiaAdicional(params: {
  precioReferencial: number
  montoOferta: number
}): number {
  const umbralC = aCentavos(umbralGarantiaAdicional(params))
  const diferenciaC = umbralC - aCentavos(params.montoOferta)
  return diferenciaC > 0 ? deCentavos(diferenciaC) : 0
}
