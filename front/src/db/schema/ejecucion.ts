import { relations } from 'drizzle-orm'
import {
  date,
  index,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core'

import { documentos, licitaciones } from './licitacion.ts'
import { itemsObra } from './obra.ts'

// Post-award tracking (S6): MODELLED ONLY, no UI in this MVP.

/** Signed contract. One per awarded tender. */
export const contratos = pgTable(
  'contratos',
  {
    id: serial().primaryKey(),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    montoAdjudicado: numeric('monto_adjudicado', { precision: 14, scale: 2 }).notNull(),
    fechaSuscripcion: date('fecha_suscripcion').notNull(),
    fechaOrdenProceder: date('fecha_orden_proceder'),
    plazoDias: integer('plazo_dias').notNull(),
    anticipoPorcentajeMaximo: numeric('anticipo_porcentaje_maximo', {
      precision: 7,
      scale: 4,
    }).notNull(),
    // Last day to request the advance payment; it is lost afterwards, so it is
    // tracked as a date derived from the signing date.
    anticipoSolicitadoHasta: date('anticipo_solicitado_hasta'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  // NOT unique on licitacionId: an award "por el total" yields one contract, but
  // formaAdjudicacion also allows por_items, por_lotes, por_tramos and por_paquetes,
  // where one process yields several contracts, possibly with different proponents.
  (t) => [index('contratos_licitacion_idx').on(t.licitacionId)],
)

/**
 * Verifiable milestone. It is declared in the DBC, so it exists before any
 * contract does: contratoId is nullable and licitacionId is always set.
 */
export const hitosVerificables = pgTable(
  'hitos_verificables',
  {
    id: serial().primaryKey(),
    contratoId: integer('contrato_id').references(() => contratos.id, {
      onDelete: 'cascade',
    }),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    numero: integer().notNull(),
    plazoDias: integer('plazo_dias').notNull(),
    // Amount as printed in the milestone table. It may not match the item it
    // cites (a known inconsistency), hence stored as declared.
    montoDeclarado: numeric('monto_declarado', { precision: 14, scale: 2 }).notNull(),
    entregable: text().notNull(),
    // Work item the milestone claims to deliver, when it can be resolved.
    itemObraId: integer('item_obra_id').references(() => itemsObra.id, {
      onDelete: 'set null',
    }),
  },
  (t) => [
    unique('hitos_verificables_licitacion_numero_uq').on(t.licitacionId, t.numero),
    index('hitos_verificables_contrato_idx').on(t.contratoId),
  ],
)

/** Payment certificate (planilla de avance) submitted for a period. */
export const planillas = pgTable(
  'planillas',
  {
    id: serial().primaryKey(),
    contratoId: integer('contrato_id')
      .notNull()
      .references(() => contratos.id, { onDelete: 'cascade' }),
    periodo: text().notNull(),
    monto: numeric({ precision: 14, scale: 2 }).notNull(),
    fechaRemisionFiscal: date('fecha_remision_fiscal'),
    fechaPago: date('fecha_pago'),
    estado: text().notNull(),
  },
  (t) => [index('planillas_contrato_idx').on(t.contratoId)],
)

export const multas = pgTable(
  'multas',
  {
    id: serial().primaryKey(),
    contratoId: integer('contrato_id')
      .notNull()
      .references(() => contratos.id, { onDelete: 'cascade' }),
    causa: text().notNull(),
    porcentaje: numeric({ precision: 7, scale: 4 }).notNull(),
    monto: numeric({ precision: 14, scale: 2 }),
    // Cumulative cap over the contract amount, when the DBC sets one.
    topeAcumuladoPct: numeric('tope_acumulado_pct', { precision: 7, scale: 4 }),
    fecha: date(),
  },
  (t) => [index('multas_contrato_idx').on(t.contratoId)],
)

/** Change order or modifying contract. */
export const modificaciones = pgTable(
  'modificaciones',
  {
    id: serial().primaryKey(),
    contratoId: integer('contrato_id')
      .notNull()
      .references(() => contratos.id, { onDelete: 'cascade' }),
    // 'orden_cambio' | 'contrato_modificatorio'
    instrumento: text().notNull(),
    monto: numeric({ precision: 14, scale: 2 }).notNull(),
    // Legal ceiling of this instrument as a percentage of the contract amount.
    limitePorcentaje: numeric('limite_porcentaje', { precision: 7, scale: 4 }).notNull(),
    fechaSolicitud: date('fecha_solicitud'),
    fechaSuscripcion: date('fecha_suscripcion'),
  },
  (t) => [index('modificaciones_contrato_idx').on(t.contratoId)],
)

export const recepciones = pgTable(
  'recepciones',
  {
    id: serial().primaryKey(),
    contratoId: integer('contrato_id')
      .notNull()
      .references(() => contratos.id, { onDelete: 'cascade' }),
    // 'provisional' | 'definitiva'
    tipo: text().notNull(),
    fecha: date(),
    actaDocumentoId: integer('acta_documento_id').references(() => documentos.id, {
      onDelete: 'set null',
    }),
  },
  (t) => [index('recepciones_contrato_idx').on(t.contratoId)],
)

export const contratosRelations = relations(contratos, ({ one, many }) => ({
  licitacion: one(licitaciones, {
    fields: [contratos.licitacionId],
    references: [licitaciones.id],
  }),
  hitos: many(hitosVerificables),
  planillas: many(planillas),
  multas: many(multas),
  modificaciones: many(modificaciones),
  recepciones: many(recepciones),
}))

export const hitosVerificablesRelations = relations(hitosVerificables, ({ one }) => ({
  contrato: one(contratos, {
    fields: [hitosVerificables.contratoId],
    references: [contratos.id],
  }),
  licitacion: one(licitaciones, {
    fields: [hitosVerificables.licitacionId],
    references: [licitaciones.id],
  }),
  itemObra: one(itemsObra, {
    fields: [hitosVerificables.itemObraId],
    references: [itemsObra.id],
  }),
}))

export const planillasRelations = relations(planillas, ({ one }) => ({
  contrato: one(contratos, {
    fields: [planillas.contratoId],
    references: [contratos.id],
  }),
}))

export const multasRelations = relations(multas, ({ one }) => ({
  contrato: one(contratos, {
    fields: [multas.contratoId],
    references: [contratos.id],
  }),
}))

export const modificacionesRelations = relations(modificaciones, ({ one }) => ({
  contrato: one(contratos, {
    fields: [modificaciones.contratoId],
    references: [contratos.id],
  }),
}))

export const recepcionesRelations = relations(recepciones, ({ one }) => ({
  contrato: one(contratos, {
    fields: [recepciones.contratoId],
    references: [contratos.id],
  }),
  actaDocumento: one(documentos, {
    fields: [recepciones.actaDocumentoId],
    references: [documentos.id],
  }),
}))

export type Contrato = typeof contratos.$inferSelect
export type NuevoContrato = typeof contratos.$inferInsert
export type HitoVerificable = typeof hitosVerificables.$inferSelect
export type NuevoHitoVerificable = typeof hitosVerificables.$inferInsert
export type Planilla = typeof planillas.$inferSelect
export type NuevaPlanilla = typeof planillas.$inferInsert
export type Multa = typeof multas.$inferSelect
export type NuevaMulta = typeof multas.$inferInsert
export type Modificacion = typeof modificaciones.$inferSelect
export type NuevaModificacion = typeof modificaciones.$inferInsert
export type Recepcion = typeof recepciones.$inferSelect
export type NuevaRecepcion = typeof recepciones.$inferInsert
