import { relations } from 'drizzle-orm'
import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core'

import {
  categoriaDiscrepancia,
  categoriaRiesgo,
  estadoConsulta,
  estadoDiscrepancia,
  estadoRiesgo,
  severidad,
} from './enums.ts'
import { documentos, licitaciones } from './licitacion.ts'

/** Written question to the entity during the clarification window. */
export const consultas = pgTable(
  'consultas',
  {
    id: serial().primaryKey(),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    numero: integer().notNull(),
    texto: text().notNull(),
    estado: estadoConsulta().notNull().default('borrador'),
    // Cut-off of the written-questions window (a plazo of its own, copied here
    // so each question can be checked without joining plazos).
    fechaLimite: timestamp('fecha_limite', { withTimezone: true }).notNull(),
    fechaEnvio: timestamp('fecha_envio', { withTimezone: true }),
    respuesta: text(),
    fechaRespuesta: timestamp('fecha_respuesta', { withTimezone: true }),
    // Document that carries the answer (minutes or amendment); keeps the answer citable.
    documentoRespuestaId: integer('documento_respuesta_id').references(() => documentos.id, {
      onDelete: 'set null',
    }),
  },
  (t) => [unique('consultas_licitacion_numero_uq').on(t.licitacionId, t.numero)],
)

export const riesgos = pgTable(
  'riesgos',
  {
    id: serial().primaryKey(),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    // Code in the risk register, e.g. 'B.1'.
    codigo: text().notNull(),
    categoria: categoriaRiesgo().notNull(),
    titulo: text().notNull(),
    impacto: text(),
    mitigacion: text(),
    severidad: severidad().notNull(),
    estado: estadoRiesgo().notNull().default('abierto'),
  },
  (t) => [unique('riesgos_licitacion_codigo_uq').on(t.licitacionId, t.codigo)],
)

/**
 * Contradiction between source documents (S4). It is domain data, not a load
 * error, and it can be escalated through a written question.
 */
export const discrepancias = pgTable(
  'discrepancias',
  {
    id: serial().primaryKey(),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    categoria: categoriaDiscrepancia().notNull(),
    titulo: text().notNull(),
    descripcion: text().notNull(),
    severidad: severidad().notNull(),
    estado: estadoDiscrepancia().notNull().default('detectada'),
    // The written question that raises this contradiction with the entity.
    consultaId: integer('consulta_id').references(() => consultas.id, {
      onDelete: 'set null',
    }),
  },
  (t) => [index('discrepancias_licitacion_idx').on(t.licitacionId)],
)

export const consultasRelations = relations(consultas, ({ one, many }) => ({
  licitacion: one(licitaciones, {
    fields: [consultas.licitacionId],
    references: [licitaciones.id],
  }),
  documentoRespuesta: one(documentos, {
    fields: [consultas.documentoRespuestaId],
    references: [documentos.id],
  }),
  discrepancias: many(discrepancias),
}))

export const riesgosRelations = relations(riesgos, ({ one }) => ({
  licitacion: one(licitaciones, {
    fields: [riesgos.licitacionId],
    references: [licitaciones.id],
  }),
}))

export const discrepanciasRelations = relations(discrepancias, ({ one }) => ({
  licitacion: one(licitaciones, {
    fields: [discrepancias.licitacionId],
    references: [licitaciones.id],
  }),
  consulta: one(consultas, {
    fields: [discrepancias.consultaId],
    references: [consultas.id],
  }),
}))

export type Consulta = typeof consultas.$inferSelect
export type NuevaConsulta = typeof consultas.$inferInsert
export type Riesgo = typeof riesgos.$inferSelect
export type NuevoRiesgo = typeof riesgos.$inferInsert
export type Discrepancia = typeof discrepancias.$inferSelect
export type NuevaDiscrepancia = typeof discrepancias.$inferInsert
