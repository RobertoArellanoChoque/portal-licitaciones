import { relations } from 'drizzle-orm'
import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  unique,
} from 'drizzle-orm/pg-core'

import { permanenciaEquipo } from './enums.ts'
import { documentos, licitaciones } from './licitacion.ts'
import { hitosVerificables } from './ejecucion.ts'

/**
 * Work item of the bill of quantities. `codigoCanonico` is the numbering WE
 * treat as authoritative; it is not a universal truth because the source
 * documents disagree (see itemsObraReferencias).
 */
export const itemsObra = pgTable(
  'items_obra',
  {
    id: serial().primaryKey(),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    codigoCanonico: text('codigo_canonico').notNull(),
    descripcion: text().notNull(),
    unidad: text().notNull(),
    cantidad: numeric({ precision: 14, scale: 2 }).notNull(),
    precioUnitario: numeric('precio_unitario', { precision: 14, scale: 2 }).notNull(),
    // Stored (not derived) because the DBC prints it and may not equal
    // cantidad * precioUnitario; the gap is itself a detectable discrepancy.
    parcial: numeric({ precision: 14, scale: 2 }).notNull(),
    orden: integer().notNull(),
  },
  (t) => [
    unique('items_obra_licitacion_codigo_uq').on(t.licitacionId, t.codigoCanonico),
    index('items_obra_licitacion_idx').on(t.licitacionId),
  ],
)

/**
 * How ONE source document numbers/describes ONE work item (S4).
 *
 * Item numbering is relative to the document that names it, not global: the
 * volumes table, the specification body and the specification index number the
 * same items differently, and the milestone table cites an item N° 8 that does
 * not exist. Flattening everything into one numbering column would erase those
 * contradictions, which is exactly what we want to detect and cite.
 */
export const itemsObraReferencias = pgTable(
  'items_obra_referencias',
  {
    id: serial().primaryKey(),
    itemObraId: integer('item_obra_id')
      .notNull()
      .references(() => itemsObra.id, { onDelete: 'cascade' }),
    documentoId: integer('documento_id')
      .notNull()
      .references(() => documentos.id, { onDelete: 'cascade' }),
    // Number exactly as the source prints it (text: may not be numeric).
    numeracionEnFuente: text('numeracion_en_fuente').notNull(),
    // Where inside the document it appears, e.g. 'cuadro de hitos verificables'.
    // A single document can number the same item twice in different sections.
    ubicacionEnFuente: text('ubicacion_en_fuente').notNull(),
    // Wording used by the source, which may differ from itemsObra.descripcion.
    descripcionEnFuente: text('descripcion_en_fuente'),
  },
  (t) => [
    unique('items_obra_ref_item_doc_ubic_uq').on(
      t.itemObraId,
      t.documentoId,
      t.ubicacionEnFuente,
    ),
    index('items_obra_ref_documento_idx').on(t.documentoId),
  ],
)

/**
 * Fixed percentage structure of the entity's unit price analyses (APU).
 * The percentages are imposed by the DBC, so we store them instead of
 * hard-coding them in domain logic.
 */
export const composicionPrecios = pgTable(
  'composicion_precios',
  {
    id: serial().primaryKey(),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    // Letter code of the APU line: 'F','O','H','L','M','P'.
    codigo: text().notNull(),
    concepto: text().notNull(),
    porcentaje: numeric({ precision: 7, scale: 4 }).notNull(),
    // Which subtotal the percentage applies to; the same % over a different
    // base yields a different amount.
    baseCalculo: text('base_calculo').notNull(),
    orden: integer().notNull(),
  },
  (t) => [
    unique('composicion_precios_licitacion_codigo_uq').on(t.licitacionId, t.codigo),
  ],
)

export const personalRequerido = pgTable(
  'personal_requerido',
  {
    id: serial().primaryKey(),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    cargo: text().notNull(),
    cantidad: integer().notNull(),
    formacion: text(),
    esClave: boolean('es_clave').notNull().default(false),
    // Staff that cannot be committed to another project at the same time.
    exclusivoDelProyecto: boolean('exclusivo_del_proyecto').notNull().default(false),
    // Whether this position earns points in the technical evaluation.
    puntuaEnEvaluacion: boolean('puntua_en_evaluacion').notNull().default(false),
    notas: text(),
  },
  (t) => [index('personal_requerido_licitacion_idx').on(t.licitacionId)],
)

export const equipoRequerido = pgTable(
  'equipo_requerido',
  {
    id: serial().primaryKey(),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    descripcion: text().notNull(),
    unidad: text(),
    cantidad: numeric({ precision: 14, scale: 2 }).notNull(),
    capacidad: text(),
    permanencia: permanenciaEquipo().notNull(),
    notas: text(),
  },
  (t) => [index('equipo_requerido_licitacion_idx').on(t.licitacionId)],
)

export const itemsObraRelations = relations(itemsObra, ({ one, many }) => ({
  licitacion: one(licitaciones, {
    fields: [itemsObra.licitacionId],
    references: [licitaciones.id],
  }),
  referencias: many(itemsObraReferencias),
  hitosVerificables: many(hitosVerificables),
}))

export const itemsObraReferenciasRelations = relations(itemsObraReferencias, ({ one }) => ({
  itemObra: one(itemsObra, {
    fields: [itemsObraReferencias.itemObraId],
    references: [itemsObra.id],
  }),
  documento: one(documentos, {
    fields: [itemsObraReferencias.documentoId],
    references: [documentos.id],
  }),
}))

export const composicionPreciosRelations = relations(composicionPrecios, ({ one }) => ({
  licitacion: one(licitaciones, {
    fields: [composicionPrecios.licitacionId],
    references: [licitaciones.id],
  }),
}))

export const personalRequeridoRelations = relations(personalRequerido, ({ one }) => ({
  licitacion: one(licitaciones, {
    fields: [personalRequerido.licitacionId],
    references: [licitaciones.id],
  }),
}))

export const equipoRequeridoRelations = relations(equipoRequerido, ({ one }) => ({
  licitacion: one(licitaciones, {
    fields: [equipoRequerido.licitacionId],
    references: [licitaciones.id],
  }),
}))

export type ItemObra = typeof itemsObra.$inferSelect
export type NuevoItemObra = typeof itemsObra.$inferInsert
export type ItemObraReferencia = typeof itemsObraReferencias.$inferSelect
export type NuevaItemObraReferencia = typeof itemsObraReferencias.$inferInsert
export type ComposicionPrecio = typeof composicionPrecios.$inferSelect
export type NuevaComposicionPrecio = typeof composicionPrecios.$inferInsert
export type PersonalRequerido = typeof personalRequerido.$inferSelect
export type NuevoPersonalRequerido = typeof personalRequerido.$inferInsert
export type EquipoRequerido = typeof equipoRequerido.$inferSelect
export type NuevoEquipoRequerido = typeof equipoRequerido.$inferInsert
