import { relations } from 'drizzle-orm'
import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core'

import {
  baseCalculoGarantia,
  canalPlazo,
  categoriaFormulario,
  estadoFormulario,
  estadoGarantia,
  estadoPlazo,
  tipoGarantia,
  tipoPlazo,
} from './enums.ts'
import { licitaciones } from './licitacion.ts'

/**
 * Deadline engine (S5). A deadline is not just a date: it knows what happens
 * if it is missed, so the UI can warn about the consequence, not only the day.
 */
export const plazos = pgTable(
  'plazos',
  {
    id: serial().primaryKey(),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    tipo: tipoPlazo().notNull(),
    titulo: text().notNull(),
    fechaHora: timestamp('fecha_hora', { withTimezone: true }).notNull(),
    // Some milestones only fix the day. When false, the time portion of
    // fechaHora is a placeholder and must not be shown or used for countdowns.
    tieneHoraDefinida: boolean('tiene_hora_definida').notNull().default(true),
    lugar: text(),
    canal: canalPlazo().notNull().default('no_aplica'),
    // Zoom meeting id and passcode. They differ per meeting, so they live on
    // the deadline and not on the tender.
    reunionId: text('reunion_id'),
    reunionCodigo: text('reunion_codigo'),
    esObligatorio: boolean('es_obligatorio').notNull().default(false),
    // True when skipping it disqualifies the proposal outright.
    descalificaSiSeOmite: boolean('descalifica_si_se_omite').notNull().default(false),
    // The actual legal effect of missing it, in the DBC's own terms (e.g. the
    // bidder is deemed to accept all contract conditions). Free text on purpose:
    // consequences are not a closed set and must be citable verbatim.
    consecuenciaOmision: text('consecuencia_omision'),
    orden: integer().notNull(),
    estado: estadoPlazo().notNull().default('pendiente'),
    notas: text(),
  },
  (t) => [index('plazos_licitacion_fecha_idx').on(t.licitacionId, t.fechaHora)],
)

/** Form of the proposal package (A-1, A-2a, ..., C-2) and its checklist state. */
export const formularios = pgTable(
  'formularios',
  {
    id: serial().primaryKey(),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    codigo: text().notNull(),
    nombre: text().notNull(),
    categoria: categoriaFormulario().notNull(),
    esObligatorio: boolean('es_obligatorio').notNull().default(true),
    // True when a missing/defective form cannot be fixed after the opening
    // act (no subsanable): it means direct disqualification.
    ausenciaEsNoSubsanable: boolean('ausencia_es_no_subsanable').notNull().default(false),
    estado: estadoFormulario().notNull().default('pendiente'),
    responsable: text(),
    notas: text(),
  },
  (t) => [unique('formularios_licitacion_codigo_uq').on(t.licitacionId, t.codigo)],
)

/**
 * Errors that disqualify without a chance to amend. Some tolerate a small
 * deviation (e.g. a guarantee amount or term), which is encoded structurally
 * so domain code can validate against it.
 */
export const erroresNoSubsanables = pgTable(
  'errores_no_subsanables',
  {
    id: serial().primaryKey(),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    numero: integer().notNull(),
    descripcion: text().notNull(),
    // 'monto' | 'plazo' | 'ninguna'. 'ninguna' means zero tolerance.
    toleranciaTipo: text('tolerancia_tipo').notNull(),
    toleranciaValor: numeric('tolerancia_valor', { precision: 14, scale: 4 }),
    // Unit of toleranciaValor, e.g. 'porcentaje' or 'dias_calendario'.
    toleranciaUnidad: text('tolerancia_unidad'),
  },
  (t) => [unique('errores_no_subsanables_licitacion_numero_uq').on(t.licitacionId, t.numero)],
)

/** Criterion of the scoring form (e.g. the five criteria of Formulario C-2). */
export const criteriosPuntaje = pgTable(
  'criterios_puntaje',
  {
    id: serial().primaryKey(),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    formularioCodigo: text('formulario_codigo').notNull(),
    numero: integer().notNull(),
    nombre: text().notNull(),
    puntajeMaximo: numeric('puntaje_maximo', { precision: 7, scale: 2 }).notNull(),
    // Score we aim for, set by the team while planning the proposal.
    puntajeObjetivo: numeric('puntaje_objetivo', { precision: 7, scale: 2 }),
    // Score we self-assess from the evidence we actually hold.
    puntajeAutoevaluado: numeric('puntaje_autoevaluado', { precision: 7, scale: 2 }),
    notas: text(),
  },
  (t) => [
    unique('criterios_puntaje_licitacion_form_num_uq').on(
      t.licitacionId,
      t.formularioCodigo,
      t.numero,
    ),
  ],
)

/**
 * Score band of a criterion. Bands are expressed as multiples of the
 * reference price (so they scale with any tender) and, when known, as the
 * equivalent amount.
 */
export const criteriosRangos = pgTable(
  'criterios_rangos',
  {
    id: serial().primaryKey(),
    criterioId: integer('criterio_id')
      .notNull()
      .references(() => criteriosPuntaje.id, { onDelete: 'cascade' }),
    descripcion: text().notNull(),
    multiploPrecioReferencialDesde: numeric('multiplo_precio_referencial_desde', {
      precision: 14,
      scale: 4,
    }),
    multiploPrecioReferencialHasta: numeric('multiplo_precio_referencial_hasta', {
      precision: 14,
      scale: 4,
    }),
    montoEquivalente: numeric('monto_equivalente', { precision: 14, scale: 2 }),
    puntaje: numeric({ precision: 7, scale: 2 }).notNull(),
    orden: integer().notNull(),
  },
  (t) => [index('criterios_rangos_criterio_idx').on(t.criterioId)],
)

export const garantias = pgTable(
  'garantias',
  {
    id: serial().primaryKey(),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    tipo: tipoGarantia().notNull(),
    // What the percentage is a percentage of (reference price, contract...).
    baseCalculo: baseCalculoGarantia('base_calculo').notNull(),
    porcentaje: numeric({ precision: 7, scale: 4 }).notNull(),
    // Null until the base is known (e.g. contract amount before award).
    monto: numeric({ precision: 14, scale: 2 }),
    vigenciaDias: integer('vigencia_dias'),
    // Tolerances only apply to guarantees whose deviation is a non-amendable
    // error (the bid bond); null elsewhere means no tolerance is defined.
    toleranciaMontoPct: numeric('tolerancia_monto_pct', { precision: 7, scale: 4 }),
    toleranciaPlazoDias: integer('tolerancia_plazo_dias'),
    estado: estadoGarantia().notNull().default('pendiente'),
    notas: text(),
  },
  (t) => [index('garantias_licitacion_idx').on(t.licitacionId)],
)

export const plazosRelations = relations(plazos, ({ one }) => ({
  licitacion: one(licitaciones, {
    fields: [plazos.licitacionId],
    references: [licitaciones.id],
  }),
}))

export const formulariosRelations = relations(formularios, ({ one }) => ({
  licitacion: one(licitaciones, {
    fields: [formularios.licitacionId],
    references: [licitaciones.id],
  }),
}))

export const erroresNoSubsanablesRelations = relations(erroresNoSubsanables, ({ one }) => ({
  licitacion: one(licitaciones, {
    fields: [erroresNoSubsanables.licitacionId],
    references: [licitaciones.id],
  }),
}))

export const criteriosPuntajeRelations = relations(criteriosPuntaje, ({ one, many }) => ({
  licitacion: one(licitaciones, {
    fields: [criteriosPuntaje.licitacionId],
    references: [licitaciones.id],
  }),
  rangos: many(criteriosRangos),
}))

export const criteriosRangosRelations = relations(criteriosRangos, ({ one }) => ({
  criterio: one(criteriosPuntaje, {
    fields: [criteriosRangos.criterioId],
    references: [criteriosPuntaje.id],
  }),
}))

export const garantiasRelations = relations(garantias, ({ one }) => ({
  licitacion: one(licitaciones, {
    fields: [garantias.licitacionId],
    references: [licitaciones.id],
  }),
}))

export type Plazo = typeof plazos.$inferSelect
export type NuevoPlazo = typeof plazos.$inferInsert
export type Formulario = typeof formularios.$inferSelect
export type NuevoFormulario = typeof formularios.$inferInsert
export type ErrorNoSubsanable = typeof erroresNoSubsanables.$inferSelect
export type NuevoErrorNoSubsanable = typeof erroresNoSubsanables.$inferInsert
export type CriterioPuntaje = typeof criteriosPuntaje.$inferSelect
export type NuevoCriterioPuntaje = typeof criteriosPuntaje.$inferInsert
export type CriterioRango = typeof criteriosRangos.$inferSelect
export type NuevoCriterioRango = typeof criteriosRangos.$inferInsert
export type Garantia = typeof garantias.$inferSelect
export type NuevaGarantia = typeof garantias.$inferInsert
