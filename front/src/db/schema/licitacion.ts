import { relations } from 'drizzle-orm'
import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

import {
  alcanceConvocatoria,
  canalPresentacion,
  estadoLicitacion,
  formaAdjudicacion,
  metodoSeleccion,
  modalidadContratacion,
  tipoContratacion,
  tipoDocumento,
} from './enums.ts'
import {
  composicionPrecios,
  equipoRequerido,
  itemsObra,
  itemsObraReferencias,
  personalRequerido,
} from './obra.ts'
import {
  criteriosPuntaje,
  erroresNoSubsanables,
  formularios,
  garantias,
  plazos,
} from './propuesta.ts'
import { consultas, discrepancias, riesgos } from './gestion.ts'
import { contratos, hitosVerificables, recepciones } from './ejecucion.ts'

/** Convocating entity (the public body that opens the tender). */
export const entidades = pgTable('entidades', {
  id: serial().primaryKey(),
  nombre: text().notNull(),
  // Code assigned by SICOES, e.g. '1601-00'. It is also a segment of the CUCE.
  codigo: text().notNull().unique(),
  // Government level (e.g. municipal, departmental, national), free text.
  nivel: text(),
  departamento: text(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

/**
 * A public tender. The CUCE is the process identity assigned by SICOES, so it
 * is the natural unique key; `id` exists only for cheap joins.
 */
export const licitaciones = pgTable(
  'licitaciones',
  {
    id: serial().primaryKey(),
    cuce: text().notNull().unique(),
    // Process number as printed in the call, e.g. 'LPN N° 011/2026'.
    numero: text().notNull(),
    // 'primera', 'segunda', ... The same process can be called again if declared void.
    convocatoria: text().notNull(),
    objeto: text().notNull(),
    entidadId: integer('entidad_id')
      .notNull()
      .references(() => entidades.id, { onDelete: 'restrict' }),
    tipoContratacion: tipoContratacion('tipo_contratacion').notNull(),
    modalidad: modalidadContratacion().notNull(),
    alcance: alcanceConvocatoria().notNull(),
    metodoSeleccion: metodoSeleccion('metodo_seleccion').notNull(),
    formaAdjudicacion: formaAdjudicacion('forma_adjudicacion').notNull(),
    estado: estadoLicitacion().notNull().default('borrador'),
    precioReferencial: numeric('precio_referencial', { precision: 14, scale: 2 }).notNull(),
    moneda: text().notNull().default('BOB'),
    // Only meaningful when the reference price is not in the local currency.
    tipoCambio: numeric('tipo_cambio', { precision: 14, scale: 4 }),
    fechaPublicacion: date('fecha_publicacion'),
    codigoPac: text('codigo_pac'),
    codigoUnspsc: text('codigo_unspsc'),
    canalPresentacion: canalPresentacion('canal_presentacion').notNull(),
    tieneSubastaElectronica: boolean('tiene_subasta_electronica').notNull().default(false),
    // Share of the reference price under which an additional performance
    // guarantee is demanded (the 85% threshold). Nullable: not every DBC has one.
    umbralGarantiaAdicionalPct: numeric('umbral_garantia_adicional_pct', {
      precision: 7,
      scale: 4,
    }),
    plazoEjecucionDias: integer('plazo_ejecucion_dias'),
    validezPropuestaDias: integer('validez_propuesta_dias'),
    // Technical score under which a proposal is disqualified. Null when the
    // selection method has no technical threshold.
    puntajeTecnicoMinimo: numeric('puntaje_tecnico_minimo', { precision: 7, scale: 2 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('licitaciones_entidad_idx').on(t.entidadId)],
)

/**
 * A source document of the tender (DBC, amendment, form, plan, minutes...).
 * Every domain fact must be able to cite one of these (S4).
 */
export const documentos = pgTable(
  'documentos',
  {
    id: serial().primaryKey(),
    licitacionId: integer('licitacion_id')
      .notNull()
      .references(() => licitaciones.id, { onDelete: 'cascade' }),
    tipo: tipoDocumento().notNull(),
    titulo: text().notNull(),
    nombreArchivo: text('nombre_archivo').notNull(),
    // Name as received, kept because the stored name may be normalised.
    nombreOriginal: text('nombre_original'),
    rutaRelativa: text('ruta_relativa').notNull(),
    // Path of the plain-text extract, used for search and citation.
    rutaExtractoTexto: text('ruta_extracto_texto'),
    // Integrity hash: detects a silently replaced DBC or amendment.
    sha256: text(),
    tamanoBytes: integer('tamano_bytes'),
    fechaDocumento: date('fecha_documento'),
    // When sources contradict each other, this marks the one that prevails.
    esFuenteDeVerdad: boolean('es_fuente_de_verdad').notNull().default(false),
    notas: text(),
  },
  (t) => [index('documentos_licitacion_idx').on(t.licitacionId)],
)

export const entidadesRelations = relations(entidades, ({ many }) => ({
  licitaciones: many(licitaciones),
}))

export const licitacionesRelations = relations(licitaciones, ({ one, many }) => ({
  entidad: one(entidades, {
    fields: [licitaciones.entidadId],
    references: [entidades.id],
  }),
  documentos: many(documentos),
  itemsObra: many(itemsObra),
  composicionPrecios: many(composicionPrecios),
  personalRequerido: many(personalRequerido),
  equipoRequerido: many(equipoRequerido),
  plazos: many(plazos),
  formularios: many(formularios),
  erroresNoSubsanables: many(erroresNoSubsanables),
  criteriosPuntaje: many(criteriosPuntaje),
  garantias: many(garantias),
  consultas: many(consultas),
  riesgos: many(riesgos),
  discrepancias: many(discrepancias),
  contratos: many(contratos),
  hitosVerificables: many(hitosVerificables),
}))

export const documentosRelations = relations(documentos, ({ one, many }) => ({
  licitacion: one(licitaciones, {
    fields: [documentos.licitacionId],
    references: [licitaciones.id],
  }),
  referenciasItems: many(itemsObraReferencias),
  consultasRespondidas: many(consultas),
  recepciones: many(recepciones),
}))

export type Entidad = typeof entidades.$inferSelect
export type NuevaEntidad = typeof entidades.$inferInsert
export type Licitacion = typeof licitaciones.$inferSelect
export type NuevaLicitacion = typeof licitaciones.$inferInsert
export type Documento = typeof documentos.$inferSelect
export type NuevoDocumento = typeof documentos.$inferInsert
