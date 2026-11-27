// Discrepancies between sources. Pure functions over plain inputs.
import { aCentavos, deCentavos } from './dinero'

/** One row of "item X is numbered N in source S". Numbering is relative to the source. */
export interface ReferenciaNumeracion {
  itemId: string
  itemDescripcion?: string
  fuente: string
  numeracionEnFuente: string
}

export interface DiscrepanciaNumeracion {
  itemId: string
  itemDescripcion?: string
  /** Every source that names the item, with the number it uses (first-seen order). */
  fuentes: { fuente: string; numeracion: string }[]
  mensaje: string
}

/** One finding per item whose numbering differs across sources. */
export function detectarNumeracionInconsistente(
  referencias: readonly ReferenciaNumeracion[],
): DiscrepanciaNumeracion[] {
  const porItem = new Map<string, ReferenciaNumeracion[]>()
  for (const ref of referencias) {
    const grupo = porItem.get(ref.itemId)
    if (grupo) grupo.push(ref)
    else porItem.set(ref.itemId, [ref])
  }

  const hallazgos: DiscrepanciaNumeracion[] = []
  for (const [itemId, grupo] of porItem) {
    const fuentes = grupo.map((r) => ({
      fuente: r.fuente,
      numeracion: r.numeracionEnFuente.trim(),
    }))
    if (new Set(fuentes.map((f) => f.numeracion)).size < 2) continue

    const itemDescripcion = grupo.find((r) => r.itemDescripcion !== undefined)?.itemDescripcion
    const detalle = fuentes.map((f) => `${f.numeracion} en ${f.fuente}`).join('; ')
    hallazgos.push({
      itemId,
      ...(itemDescripcion !== undefined && { itemDescripcion }),
      fuentes,
      mensaje: `El ítem «${itemDescripcion ?? itemId}» tiene numeración distinta según la fuente: ${detalle}.`,
    })
  }
  return hallazgos
}

export interface ItemMonto {
  numeracion: string
  monto: number
}

export interface CoincidenciaSuma {
  /** 'item' when a single item matches, 'suma' for a contiguous run of 2+ items. */
  tipo: 'item' | 'suma'
  /** Zero-based index of the first item of the run, in the given order. */
  desde: number
  /** Zero-based index of the last item of the run (inclusive). */
  hasta: number
  items: string[]
  suma: number
}

/**
 * Checks whether a declared amount equals a single item or the sum of a contiguous
 * run of items (in the given order). Sums run on integer cents, so they are exact.
 */
export function sumaCoincideConItems(params: {
  montoDeclarado: number
  items: readonly ItemMonto[]
}): { coincide: boolean; coincidencias: CoincidenciaSuma[] } {
  const objetivoC = aCentavos(params.montoDeclarado)
  const { items } = params
  const coincidencias: CoincidenciaSuma[] = []

  for (let desde = 0; desde < items.length; desde++) {
    let acumuladoC = 0
    for (let hasta = desde; hasta < items.length; hasta++) {
      acumuladoC += aCentavos(items[hasta]!.monto)
      if (acumuladoC === objetivoC) {
        coincidencias.push({
          tipo: hasta === desde ? 'item' : 'suma',
          desde,
          hasta,
          items: items.slice(desde, hasta + 1).map((i) => i.numeracion),
          suma: deCentavos(acumuladoC),
        })
      }
    }
  }
  return { coincide: coincidencias.length > 0, coincidencias }
}
