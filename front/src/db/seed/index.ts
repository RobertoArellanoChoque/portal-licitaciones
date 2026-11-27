/**
 * Idempotent seed runner for LPN N° 011/2026 (empedrado, GAM Tarija).
 *
 * Strategy: the CUCE is the identity of the tender. If a tender with that CUCE
 * already exists it is deleted (every child table cascades from it) and the
 * whole data set is inserted again, all inside ONE transaction, so a partial
 * seed never lands and running it twice yields identical row counts.
 *
 * Cross-references in the data files are expressed by business key
 * (ClaveDocumento, codigoCanonico, numero de consulta); they are resolved to
 * the ids inserted in this very run.
 */
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

import * as schema from '../schema.ts'
import {
  composicionPrecios,
  documentos,
  entidad,
  itemsObra,
  itemsObraReferencias,
  licitacion,
  plazos,
} from './empedrado.ts'
import {
  consultas,
  criteriosPuntaje,
  discrepancias,
  equipoRequerido,
  erroresNoSubsanables,
  formularios,
  garantias,
  hitosVerificables,
  personalRequerido,
  riesgos,
} from './empedrado-propuesta.ts'

export type BaseDatos = NodePgDatabase<typeof schema>

export type ResumenSeed = {
  cuce: string
  /** True when a previous load of the same CUCE existed and was replaced. */
  reemplazo: boolean
  filas: Record<string, number>
}

/** Where the original documents live, relative to the lic-empedrado folder. */
const CARPETA_ORIGINALES = '01-documentos-originales'

/** Optional-key shapes: the `as const` rows omit keys the schema allows. */
type PlazoFuente = {
  tipo: (typeof schema.tipoPlazo.enumValues)[number]
  titulo: string
  fechaHora: string
  tieneHoraDefinida: boolean
  lugar?: string
  canal: (typeof schema.canalPlazo.enumValues)[number]
  reunionId?: string
  reunionCodigo?: string
  esObligatorio: boolean
  descalificaSiSeOmite: boolean
  consecuenciaOmision: string | null
  orden: number
}

type RangoFuente = {
  descripcion: string
  multiploDesde?: string
  multiploHasta?: string
  montoEquivalente?: string
  puntaje: number
  orden: number
}

type DiscrepanciaFuente = {
  categoria: (typeof schema.categoriaDiscrepancia.enumValues)[number]
  severidad: (typeof schema.severidad.enumValues)[number]
  estado: (typeof schema.estadoDiscrepancia.enumValues)[number]
  consultaNumero?: number
  titulo: string
  descripcion: string
}

function resolver(mapa: Map<string, number>, clave: string, contexto: string): number {
  const id = mapa.get(clave)
  if (id === undefined) {
    throw new Error(`Referencia sin resolver: ${contexto} "${clave}"`)
  }
  return id
}

export interface OpcionesSeed {
  /**
   * When true, an existing tender with this CUCE is left untouched and nothing
   * is written. Required for the production boot path: the default behaviour
   * DELETES and reinserts, which would wipe real work every deploy -- a
   * consulta marked `enviada` by the team would silently go back to `borrador`.
   */
  soloSiFalta?: boolean
}

/** Reports that an existing tender was left as it was, writing nothing. */
export interface SeedOmitido {
  cuce: string
  omitido: true
}

export async function sembrarEmpedrado(
  db: BaseDatos,
  opciones: OpcionesSeed = {},
): Promise<ResumenSeed | SeedOmitido> {
  if (opciones.soloSiFalta) {
    const existente = await db
      .select({ id: schema.licitaciones.id })
      .from(schema.licitaciones)
      .where(eq(schema.licitaciones.cuce, licitacion.cuce))
      .limit(1)
    if (existente.length > 0) {
      return { cuce: licitacion.cuce, omitido: true }
    }
  }
  return db.transaction(async (tx) => {
    // 0. Clean replace keyed on the CUCE. Children cascade.
    const borradas = await tx
      .delete(schema.licitaciones)
      .where(eq(schema.licitaciones.cuce, licitacion.cuce))
      .returning({ id: schema.licitaciones.id })
    const reemplazo = borradas.length > 0

    // 1. entidades: shared across tenders, so reuse it when it already exists.
    const [ent] = await tx
      .insert(schema.entidades)
      .values({ ...entidad })
      .onConflictDoUpdate({
        target: schema.entidades.codigo,
        set: { nombre: entidad.nombre, nivel: entidad.nivel, departamento: entidad.departamento },
      })
      .returning({ id: schema.entidades.id })

    // 2. licitaciones
    const [lic] = await tx
      .insert(schema.licitaciones)
      .values({
        ...licitacion,
        entidadId: ent.id,
        // numeric(7,2) is a string in the driver; the source holds an integer.
        puntajeTecnicoMinimo: String(licitacion.puntajeTecnicoMinimo),
      })
      .returning({ id: schema.licitaciones.id })
    const licitacionId = lic.id

    // 3. documentos. rutaRelativa is derived from the real file name inside
    // the originals folder; the extract path is not in the data, so it stays null.
    const documentoIds = new Map<string, number>()
    for (const { clave, ...doc } of documentos) {
      const [fila] = await tx
        .insert(schema.documentos)
        .values({
          ...doc,
          licitacionId,
          rutaRelativa: `${CARPETA_ORIGINALES}/${doc.nombreArchivo}`,
        })
        .returning({ id: schema.documentos.id })
      documentoIds.set(clave, fila.id)
    }

    // 4. itemsObra
    const itemIds = new Map<string, number>()
    for (const item of itemsObra) {
      const [fila] = await tx
        .insert(schema.itemsObra)
        .values({ ...item, licitacionId })
        .returning({ id: schema.itemsObra.id })
      itemIds.set(item.codigoCanonico, fila.id)
    }

    // 5. itemsObraReferencias: resolved by (documento clave, codigoCanonico).
    await tx.insert(schema.itemsObraReferencias).values(
      itemsObraReferencias.map(({ documento, codigoCanonico, ...ref }) => ({
        ...ref,
        itemObraId: resolver(itemIds, codigoCanonico, 'ítem'),
        documentoId: resolver(documentoIds, documento, 'documento'),
      })),
    )

    // 6. composicionPrecios
    await tx
      .insert(schema.composicionPrecios)
      .values(composicionPrecios.map((c) => ({ ...c, licitacionId })))

    // 7. plazos
    const plazosFuente: readonly PlazoFuente[] = plazos
    await tx.insert(schema.plazos).values(
      plazosFuente.map((p) => ({
        ...p,
        licitacionId,
        fechaHora: new Date(p.fechaHora),
      })),
    )

    // 8. formularios
    await tx
      .insert(schema.formularios)
      .values(formularios.map((f) => ({ ...f, licitacionId })))

    // 9. erroresNoSubsanables
    await tx
      .insert(schema.erroresNoSubsanables)
      .values(erroresNoSubsanables.map((e) => ({ ...e, licitacionId })))

    // 10-11. criteriosPuntaje, then its rangos with the criterion id.
    let totalRangos = 0
    for (const { rangos, ...criterio } of criteriosPuntaje) {
      const [fila] = await tx
        .insert(schema.criteriosPuntaje)
        .values({
          ...criterio,
          licitacionId,
          formularioCodigo: 'C-2',
          puntajeMaximo: String(criterio.puntajeMaximo),
        })
        .returning({ id: schema.criteriosPuntaje.id })
      const rangosFuente: readonly RangoFuente[] = rangos
      await tx.insert(schema.criteriosRangos).values(
        rangosFuente.map(({ multiploDesde, multiploHasta, ...r }) => ({
          ...r,
          criterioId: fila.id,
          multiploPrecioReferencialDesde: multiploDesde,
          multiploPrecioReferencialHasta: multiploHasta,
          puntaje: String(r.puntaje),
        })),
      )
      totalRangos += rangosFuente.length
    }

    // 12. garantias
    await tx
      .insert(schema.garantias)
      .values(garantias.map((g) => ({ ...g, licitacionId })))

    // 13. consultas. The DB requires the cut-off of the written-questions
    // window; it is the consultas_escritas deadline already in the data.
    const plazoConsultas = plazosFuente.find((p) => p.tipo === 'consultas_escritas')
    if (!plazoConsultas) {
      throw new Error('Falta el plazo consultas_escritas para fechar las consultas')
    }
    const fechaLimite = new Date(plazoConsultas.fechaHora)
    const consultaIds = new Map<string, number>()
    for (const consulta of consultas) {
      const [fila] = await tx
        .insert(schema.consultas)
        .values({ ...consulta, licitacionId, fechaLimite })
        .returning({ id: schema.consultas.id })
      consultaIds.set(String(consulta.numero), fila.id)
    }

    // 14. discrepancias: consultaId only when the row names a consulta.
    await tx.insert(schema.discrepancias).values(
      discrepancias.map((d) => {
        const { consultaNumero, ...resto }: DiscrepanciaFuente = d
        return {
          ...resto,
          licitacionId,
          consultaId:
            consultaNumero === undefined
              ? null
              : resolver(consultaIds, String(consultaNumero), 'consulta'),
        }
      }),
    )

    // 15. riesgos
    await tx.insert(schema.riesgos).values(riesgos.map((r) => ({ ...r, licitacionId })))

    // 16. personalRequerido
    await tx
      .insert(schema.personalRequerido)
      .values(personalRequerido.map((p) => ({ ...p, licitacionId })))

    // 17. equipoRequerido (numeric column: the source holds integers).
    await tx.insert(schema.equipoRequerido).values(
      equipoRequerido.map((e) => ({ ...e, licitacionId, cantidad: String(e.cantidad) })),
    )

    // 18. hitosVerificables: no contract yet, so contratoId stays null.
    await tx.insert(schema.hitosVerificables).values(
      hitosVerificables.map(({ itemCodigoCanonico, ...h }) => ({
        ...h,
        licitacionId,
        contratoId: null,
        itemObraId: resolver(itemIds, itemCodigoCanonico, 'ítem'),
      })),
    )

    return {
      cuce: licitacion.cuce,
      reemplazo,
      filas: {
        documentos: documentos.length,
        items_obra: itemsObra.length,
        items_obra_referencias: itemsObraReferencias.length,
        composicion_precios: composicionPrecios.length,
        plazos: plazos.length,
        formularios: formularios.length,
        errores_no_subsanables: erroresNoSubsanables.length,
        criterios_puntaje: criteriosPuntaje.length,
        criterios_rangos: totalRangos,
        garantias: garantias.length,
        consultas: consultas.length,
        discrepancias: discrepancias.length,
        riesgos: riesgos.length,
        personal_requerido: personalRequerido.length,
        equipo_requerido: equipoRequerido.length,
        hitos_verificables: hitosVerificables.length,
      },
    }
  })
}

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL
  if (!url) {
    throw new Error('DATABASE_URL no está definida')
  }
  // --solo-si-falta is what the production start command uses, so a redeploy
  // never overwrites data the team entered.
  const soloSiFalta = process.argv.includes('--solo-si-falta')
  const pool = new pg.Pool({ connectionString: url })
  try {
    const resumen = await sembrarEmpedrado(drizzle(pool, { schema }), { soloSiFalta })
    if ('omitido' in resumen) {
      console.log(`Licitación ${resumen.cuce} ya está cargada: no se tocó nada.`)
      return
    }
    console.log(
      resumen.reemplazo
        ? `Licitación ${resumen.cuce} ya existía: reemplazada.`
        : `Licitación ${resumen.cuce} cargada por primera vez.`,
    )
    console.table(resumen.filas)
  } finally {
    await pool.end()
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(error)
    process.exitCode = 1
  })
}
