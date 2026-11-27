import { pgEnum } from 'drizzle-orm/pg-core'

// Domain identifiers stay in Spanish on purpose: CUCE, DBC, APU, planilla and
// anticipo are normative terms defined by Bolivia's D.S. 0181 (NB-SABS).
// Translating them loses precision -- a "planilla" is neither an invoice nor a
// payroll. Comments and infrastructure code are in English.

export const tipoContratacion = pgEnum('tipo_contratacion', [
  'obras',
  'bienes',
  'servicios_generales',
  'servicios_consultoria',
])

export const modalidadContratacion = pgEnum('modalidad_contratacion', [
  'licitacion_publica',
  'anpe',
  'contratacion_menor',
  'contratacion_directa',
])

/** National or international scope of the call, which drives legal terms. */
export const alcanceConvocatoria = pgEnum('alcance_convocatoria', [
  'nacional',
  'internacional',
])

export const metodoSeleccion = pgEnum('metodo_seleccion', [
  'calidad_propuesta_tecnica_costo',
  'calidad',
  'precio_evaluado_mas_bajo',
  'presupuesto_fijo',
])

export const formaAdjudicacion = pgEnum('forma_adjudicacion', [
  'por_el_total',
  'por_items',
  'por_lotes',
  'por_tramos',
  'por_paquetes',
])

/**
 * Lifecycle of the contracting process. `adjudicada` is the event that may give
 * birth to a contract; `desierta` closes the process without one.
 */
export const estadoLicitacion = pgEnum('estado_licitacion', [
  'borrador',
  'vigente',
  'en_evaluacion',
  'adjudicada',
  'desierta',
  'anulada',
  'contratada',
])

export const canalPresentacion = pgEnum('canal_presentacion', [
  'electronico_rupe',
  'fisico',
  'mixto',
])

export const tipoDocumento = pgEnum('tipo_documento', [
  'ficha_sicoes',
  'dbc',
  'enmienda_dbc',
  'convocatoria',
  'especificacion_tecnica',
  'analisis_precios_unitarios',
  'formulario',
  'plano',
  'estudio_suelos',
  'acta',
  'respuesta_consulta',
  'otro',
])

/**
 * A deadline's kind. Every one of these carries a legal consequence, which is
 * why the kind is modelled and not just a date.
 */
export const tipoPlazo = pgEnum('tipo_plazo', [
  'publicacion',
  'inspeccion_previa',
  'consultas_escritas',
  'reunion_aclaracion',
  'aprobacion_dbc',
  'presentacion_propuestas',
  'subasta_electronica',
  'acto_apertura',
  'adjudicacion',
  'presentacion_documentos_contrato',
  'formalizacion_contrato',
  'entrega_definitiva',
  'otro',
])

export const canalPlazo = pgEnum('canal_plazo', [
  'presencial',
  'virtual',
  'mixto',
  'electronico',
  'correo',
  'no_aplica',
])

export const estadoPlazo = pgEnum('estado_plazo', [
  'pendiente',
  'cumplido',
  'omitido',
  'vencido',
  'no_aplica',
])

export const categoriaFormulario = pgEnum('categoria_formulario', [
  'administrativo_legal',
  'tecnico',
  'economico',
])

export const estadoFormulario = pgEnum('estado_formulario', [
  'pendiente',
  'en_curso',
  'listo',
  'verificado',
  'no_aplica',
])

/** What a guarantee is a percentage of. */
export const baseCalculoGarantia = pgEnum('base_calculo_garantia', [
  'precio_referencial',
  'monto_contrato',
  'monto_anticipo',
  'diferencia_umbral_85',
  'monto_ejecucion_restante',
])

export const tipoGarantia = pgEnum('tipo_garantia', [
  'seriedad_propuesta',
  'cumplimiento_contrato',
  'adicional_cumplimiento',
  'correcta_inversion_anticipo',
])

export const estadoGarantia = pgEnum('estado_garantia', [
  'no_requerida',
  'pendiente',
  'en_tramite',
  'emitida',
  'presentada',
  'devuelta',
  'ejecutada',
])

export const estadoConsulta = pgEnum('estado_consulta', [
  'borrador',
  'enviada',
  'respondida',
  'sin_respuesta',
  'descartada',
])

export const categoriaRiesgo = pgEnum('categoria_riesgo', [
  'tecnico',
  'administrativo',
  'financiero',
  'plazo',
  'descalificacion',
])

export const severidad = pgEnum('severidad', ['baja', 'media', 'alta', 'critica'])

export const estadoRiesgo = pgEnum('estado_riesgo', [
  'abierto',
  'mitigado',
  'aceptado',
  'materializado',
  'cerrado',
])

/**
 * A contradiction between source documents. This is domain data, not a load
 * error: the empedrado tender ships with three different item numberings.
 */
export const categoriaDiscrepancia = pgEnum('categoria_discrepancia', [
  'numeracion_items',
  'monto',
  'plazo',
  'puntaje',
  'alcance',
  'informacion_faltante',
])

export const estadoDiscrepancia = pgEnum('estado_discrepancia', [
  'detectada',
  'consultada',
  'resuelta',
  'asumida',
])

export const permanenciaEquipo = pgEnum('permanencia_equipo', [
  'permanente',
  'a_requerimiento',
])
