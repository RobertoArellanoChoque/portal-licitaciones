/**
 * Real data of LPN N° 011/2026 "Ampliación Empedrado de Vías Distrito 10
 * Cercado - Tarija", GAM Tarija, CUCE 26-1601-00-1715123-1-1.
 *
 * Every value here was transcribed from the tender's own documents (SICOES
 * sheet, DBC, Form C-2, technical specs, unit-price analysis, public call).
 * Nothing is invented or rounded: amounts are strings so that PostgreSQL
 * `numeric` keeps them exact and no float ever touches the money.
 *
 * This module is pure data with no database import, so it can be read by
 * tests and by the seed runner alike.
 */

/** Keys used to cross-reference documents without relying on insertion ids. */
export type ClaveDocumento =
  | 'ficha_sicoes'
  | 'dbc'
  | 'convocatoria'
  | 'especificacion_tecnica'
  | 'apu'
  | 'formulario_c2'

export const entidad = {
  nombre: 'Gobierno Autónomo Municipal de Tarija',
  codigo: '1601-00',
  nivel: 'municipal',
  departamento: 'Tarija',
} as const

export const licitacion = {
  cuce: '26-1601-00-1715123-1-1',
  numero: 'LPN N° 011/2026',
  convocatoria: 'Primera',
  objeto: 'AMPLIACIÓN EMPEDRADO DE VÍAS DISTRITO 10 CERCADO - TARIJA',
  tipoContratacion: 'obras',
  modalidad: 'licitacion_publica',
  alcance: 'nacional',
  metodoSeleccion: 'calidad_propuesta_tecnica_costo',
  formaAdjudicacion: 'por_el_total',
  estado: 'vigente',
  precioReferencial: '2282796.61',
  moneda: 'BOB',
  tipoCambio: '1.00',
  fechaPublicacion: '2026-11-26',
  codigoPac: '2192833',
  codigoUnspsc: '7214100',
  canalPresentacion: 'electronico_rupe',
  tieneSubastaElectronica: true,
  // Below 85% of the reference price an additional guarantee is required.
  umbralGarantiaAdicionalPct: '85.0000',
  plazoEjecucionDias: 75,
  validezPropuestaDias: 60,
  puntajeTecnicoMinimo: 70,
} as const

export const documentos = [
  {
    clave: 'ficha_sicoes' as ClaveDocumento,
    tipo: 'ficha_sicoes',
    titulo: 'Ficha del proceso en SICOES',
    nombreArchivo: 'Ficha-SICOES-CUCE-26-1601-00-1715123-1-1.pdf',
    nombreOriginal: '26-1601-00-1715123-1-1.pdf',
    esFuenteDeVerdad: true,
    notas: 'CUCE, cronograma oficial y precio referencial.',
  },
  {
    clave: 'dbc' as ClaveDocumento,
    tipo: 'dbc',
    titulo: 'Documento Base de Contratación',
    nombreArchivo: 'DBC-LPN-011-2026.docx',
    nombreOriginal: '5NB9sHLpNt.docx',
    esFuenteDeVerdad: true,
    notas:
      'Reglas, formularios y modelo de contrato. El numeral 27 tiene las fórmulas de evaluación en campos de ecuación de Word, que no sobreviven a la conversión a texto.',
  },
  {
    clave: 'convocatoria' as ClaveDocumento,
    tipo: 'convocatoria',
    titulo: 'Convocatoria pública (Parte III, Anexo 1)',
    nombreArchivo: 'Convocatoria-publica-Anexo1.pdf',
    nombreOriginal: 'YC2CtA7.pages',
    esFuenteDeVerdad: true,
    notas: 'Datos del proceso, RPC responsable y Zoom del acto de apertura.',
  },
  {
    clave: 'especificacion_tecnica' as ClaveDocumento,
    tipo: 'especificacion_tecnica',
    titulo: 'Especificaciones técnicas',
    nombreArchivo: 'Especificaciones-tecnicas.doc',
    nombreOriginal: 'ESPC TEC EMPEDRADO DE CALLES.doc',
    esFuenteDeVerdad: true,
    notas:
      'Materiales, ejecución, medición y pago por ítem. Usa una numeración en el cuerpo y otra distinta en su índice.',
  },
  {
    clave: 'apu' as ClaveDocumento,
    tipo: 'analisis_precios_unitarios',
    titulo: 'Análisis de precios unitarios referenciales',
    nombreArchivo: 'Analisis-precios-unitarios.xlsx',
    nombreOriginal: 'precios unitarios.xlsx',
    esFuenteDeVerdad: true,
    notas: 'APU de los 8 ítems. El total coincide exactamente con el precio referencial.',
  },
  {
    clave: 'formulario_c2' as ClaveDocumento,
    tipo: 'formulario',
    titulo: 'Formulario C-2 — condiciones adicionales',
    nombreArchivo: 'Formulario-C2-condiciones-adicionales.docx',
    nombreOriginal: 'C2 empedrado D-10.docx',
    esFuenteDeVerdad: true,
    notas:
      'Personal clave, equipo mínimo, cuadro de volúmenes, hitos verificables y la matriz de 30 puntos.',
  },
] as const

/**
 * The 8 budget items. `codigoCanonico` follows the volumes table and the unit
 * price analysis, which agree with each other and whose total matches the
 * published reference price exactly.
 */
export const itemsObra = [
  {
    codigoCanonico: '1',
    descripcion: 'Replanteo y trazado',
    unidad: 'm2',
    cantidad: '12799.37',
    precioUnitario: '1.39',
    parcial: '17791.12',
    orden: 1,
  },
  {
    codigoCanonico: '2',
    descripcion: 'Excavación c/maquinaria y retiro de escombros',
    unidad: 'm3',
    cantidad: '2979.65',
    precioUnitario: '44.72',
    parcial: '133249.95',
    orden: 2,
  },
  {
    codigoCanonico: '3',
    descripcion: 'Relleno y compactado c/equipo sin material',
    unidad: 'm3',
    cantidad: '440.12',
    precioUnitario: '65.35',
    parcial: '28761.84',
    orden: 3,
  },
  {
    codigoCanonico: '4',
    descripcion: 'Subrasante mejorada',
    unidad: 'm2',
    cantidad: '12799.37',
    precioUnitario: '22.50',
    parcial: '287985.83',
    orden: 4,
  },
  {
    codigoCanonico: '5',
    descripcion: 'Empedrado',
    unidad: 'm2',
    cantidad: '11853.52',
    precioUnitario: '114.61',
    parcial: '1358531.93',
    orden: 5,
  },
  {
    codigoCanonico: '6',
    descripcion: 'Cunetas de hormigón simple H21',
    unidad: 'm',
    cantidad: '2618.49',
    precioUnitario: '111.43',
    parcial: '291778.34',
    orden: 6,
  },
  {
    codigoCanonico: '7',
    descripcion: 'Cordón cuneta de hormigón simple H21',
    unidad: 'm',
    cantidad: '543.64',
    precioUnitario: '258.17',
    parcial: '140351.54',
    orden: 7,
  },
  {
    codigoCanonico: '8',
    descripcion: 'Cordón de sujeción de hormigón simple 0,15 × 0,25 m',
    unidad: 'm',
    cantidad: '170.05',
    precioUnitario: '143.17',
    parcial: '24346.06',
    orden: 8,
  },
] as const

/**
 * How each source numbers the same item. This is the heart of the model: the
 * tender ships THREE different numberings, and the milestone table cites an
 * "ítem N° 8 — Empedrado" that does not exist in the volumes table. Flattening
 * these into a single number would erase the contradiction.
 *
 * Only the items whose numbering actually varies are recorded per source,
 * plus the canonical references, so a discrepancy check has both sides.
 */
export const itemsObraReferencias = [
  // Volumes table (Form C-2) and unit price analysis: the canonical numbering.
  { codigoCanonico: '5', documento: 'formulario_c2', numeracionEnFuente: '5', ubicacionEnFuente: 'cuadro de volúmenes de obra', descripcionEnFuente: 'EMPEDRADO' },
  { codigoCanonico: '5', documento: 'apu', numeracionEnFuente: '5', ubicacionEnFuente: 'análisis de precios unitarios', descripcionEnFuente: 'EMPEDRADO' },
  { codigoCanonico: '6', documento: 'formulario_c2', numeracionEnFuente: '6', ubicacionEnFuente: 'cuadro de volúmenes de obra', descripcionEnFuente: 'CUNETAS DE Hº Sº H21' },
  { codigoCanonico: '7', documento: 'formulario_c2', numeracionEnFuente: '7', ubicacionEnFuente: 'cuadro de volúmenes de obra', descripcionEnFuente: 'CORDÓN CUNETA DE Hº Sº H21' },
  { codigoCanonico: '8', documento: 'formulario_c2', numeracionEnFuente: '8', ubicacionEnFuente: 'cuadro de volúmenes de obra', descripcionEnFuente: 'CORDÓN DE SUJECIÓN Hº Sº 0,15 x 0,25 m' },

  // Technical specifications, BODY: agrees on 5 and 6, diverges later.
  { codigoCanonico: '5', documento: 'especificacion_tecnica', numeracionEnFuente: '5', ubicacionEnFuente: 'cuerpo de las especificaciones técnicas', descripcionEnFuente: 'EMPEDRADO' },
  { codigoCanonico: '6', documento: 'especificacion_tecnica', numeracionEnFuente: '6', ubicacionEnFuente: 'cuerpo de las especificaciones técnicas', descripcionEnFuente: 'CUNETAS' },

  // Technical specifications, INDEX: shifts cunetas, cordón cuneta and cordón
  // de sujeción by one. Same document, different section: that is why the
  // unique key includes ubicacionEnFuente.
  { codigoCanonico: '6', documento: 'especificacion_tecnica', numeracionEnFuente: '7', ubicacionEnFuente: 'índice de las especificaciones técnicas', descripcionEnFuente: 'CUNETAS' },
  { codigoCanonico: '7', documento: 'especificacion_tecnica', numeracionEnFuente: '8', ubicacionEnFuente: 'índice de las especificaciones técnicas', descripcionEnFuente: 'CORDÓN CUNETA' },
  { codigoCanonico: '8', documento: 'especificacion_tecnica', numeracionEnFuente: '9', ubicacionEnFuente: 'índice de las especificaciones técnicas', descripcionEnFuente: 'CORDÓN DE SUJECIÓN' },

  // Verifiable milestones table: calls empedrado "ítem N° 8". That number
  // belongs to cordón de sujeción in the volumes table.
  { codigoCanonico: '5', documento: 'formulario_c2', numeracionEnFuente: '8', ubicacionEnFuente: 'cuadro de hitos verificables', descripcionEnFuente: 'ITEM Nº8.- EMPEDRADO' },
  { codigoCanonico: '4', documento: 'formulario_c2', numeracionEnFuente: '4', ubicacionEnFuente: 'cuadro de hitos verificables', descripcionEnFuente: 'ÍTEM N° 4 - SUBRASANTE MEJORADA' },
] as const

/**
 * The APU percentage structure. The entity used the same percentages for all
 * eight items, so they belong to the tender, not to an individual item.
 */
export const composicionPrecios = [
  { codigo: 'F', concepto: 'Cargas sociales', porcentaje: '55.0000', baseCalculo: 'subtotal mano de obra (E)', orden: 1 },
  { codigo: 'O', concepto: 'IVA', porcentaje: '14.9400', baseCalculo: 'mano de obra más cargas sociales (E + F)', orden: 2 },
  { codigo: 'H', concepto: 'Herramientas menores', porcentaje: '5.0000', baseCalculo: 'total mano de obra (G)', orden: 3 },
  { codigo: 'L', concepto: 'Gastos generales y administrativos', porcentaje: '5.0000', baseCalculo: 'subtotal (J)', orden: 4 },
  { codigo: 'M', concepto: 'Utilidad', porcentaje: '5.0000', baseCalculo: 'subtotal más gastos generales (J + L)', orden: 5 },
  { codigo: 'P', concepto: 'Impuesto a las Transacciones (IT)', porcentaje: '3.0900', baseCalculo: 'parcial (N)', orden: 6 },
] as const

/**
 * The 13 process milestones. `consecuenciaOmision` carries the legal effect of
 * not showing up, which is the whole reason a deadline is modelled as more
 * than a date: the DBC says that skipping the site inspection means accepting
 * every condition of the process and of the contract.
 */
export const plazos = [
  {
    tipo: 'publicacion',
    titulo: 'Inicio del proceso y publicación en SICOES',
    fechaHora: '2026-11-26T00:00:00-04:00',
    tieneHoraDefinida: false,
    lugar: 'Unidad de Contrataciones Mayores',
    canal: 'no_aplica',
    esObligatorio: false,
    descalificaSiSeOmite: false,
    consecuenciaOmision: null,
    orden: 1,
  },
  {
    tipo: 'inspeccion_previa',
    titulo: 'Inspección previa',
    fechaHora: '2026-12-01T08:00:00-04:00',
    tieneHoraDefinida: true,
    lugar:
      'Dirección de Proyectos, Unidad de Cálculo y Diseño de Proyectos, Posta Municipal',
    canal: 'presencial',
    esObligatorio: true,
    descalificaSiSeOmite: false,
    consecuenciaOmision:
      'El DBC usa "deberá", pero no sanciona la ausencia con descalificación: quien no inspecciona acepta tácitamente todas las condiciones del proceso de contratación y del contrato, y renuncia a reclamar. Agravado por la cláusula que declara el suelo de excavación "tipo común" y excluye contrato modificatorio si emerge roca dura.',
    orden: 2,
  },
  {
    tipo: 'consultas_escritas',
    titulo: 'Límite para consultas escritas',
    fechaHora: '2026-12-02T18:00:00-04:00',
    tieneHoraDefinida: true,
    lugar: 'gobiernoautonomomuntarija@gmail.com',
    canal: 'correo',
    esObligatorio: false,
    descalificaSiSeOmite: false,
    consecuenciaOmision:
      'Se pierde la única vía formal para que las respuestas queden por escrito. Enviarlas también incorpora al proponente a la lista de destinatarios del Acta de la reunión de aclaración.',
    orden: 3,
  },
  {
    tipo: 'reunion_aclaracion',
    titulo: 'Reunión de aclaración',
    fechaHora: '2026-12-03T09:00:00-04:00',
    tieneHoraDefinida: true,
    lugar: 'Unidad de Contrataciones Mayores',
    canal: 'mixto',
    reunionId: '853 7180 4359',
    reunionCodigo: 'Sv423q',
    esObligatorio: false,
    descalificaSiSeOmite: false,
    consecuenciaOmision:
      'Se pierde la discusión en vivo. El Acta se publica en SICOES igual y se remite por correo a quienes hayan consultado.',
    orden: 4,
  },
  {
    tipo: 'aprobacion_dbc',
    titulo: 'Aprobación del DBC, con enmiendas si hubiera',
    fechaHora: '2026-12-08T00:00:00-04:00',
    tieneHoraDefinida: false,
    canal: 'no_aplica',
    esObligatorio: false,
    descalificaSiSeOmite: false,
    consecuenciaOmision:
      'Las enmiendas pueden cambiar requisitos. Hay que revisar el DBC aprobado publicado en SICOES.',
    orden: 5,
  },
  {
    tipo: 'presentacion_propuestas',
    titulo: 'Presentación de propuestas',
    fechaHora: '2026-12-17T09:00:00-04:00',
    tieneHoraDefinida: true,
    lugar: 'Electrónico vía RUPE',
    canal: 'electronico',
    esObligatorio: true,
    descalificaSiSeOmite: true,
    consecuenciaOmision:
      'No presentar la propuesta en plazo deja al proponente fuera del proceso. Si se opta por depósito bancario, ejecutarlo al menos 2 horas antes del cierre.',
    orden: 6,
  },
  {
    tipo: 'subasta_electronica',
    titulo: 'Inicio de la subasta electrónica',
    fechaHora: '2026-12-17T09:05:00-04:00',
    tieneHoraDefinida: true,
    canal: 'electronico',
    esObligatorio: false,
    descalificaSiSeOmite: false,
    consecuenciaOmision:
      'La subasta es donde se mejora el precio. Cualquier baja sale de la utilidad: hay que definir el precio piso antes.',
    orden: 7,
  },
  {
    tipo: 'subasta_electronica',
    titulo: 'Cierre preliminar de la subasta electrónica',
    fechaHora: '2026-12-17T09:59:00-04:00',
    tieneHoraDefinida: true,
    canal: 'electronico',
    esObligatorio: false,
    descalificaSiSeOmite: false,
    consecuenciaOmision: null,
    orden: 8,
  },
  {
    tipo: 'acto_apertura',
    titulo: 'Acto de apertura de propuestas',
    fechaHora: '2026-12-17T10:00:00-04:00',
    tieneHoraDefinida: true,
    lugar: 'Unidad de Contrataciones Mayores',
    canal: 'mixto',
    reunionId: '838 4777 8531',
    reunionCodigo: '8drmxZ',
    esObligatorio: false,
    descalificaSiSeOmite: false,
    consecuenciaOmision:
      'No exige asistencia. Es el único momento en que se ve quién se presentó y a qué precio quedó tras la subasta.',
    orden: 9,
  },
  {
    tipo: 'adjudicacion',
    titulo: 'Adjudicación',
    fechaHora: '2026-12-22T00:00:00-04:00',
    tieneHoraDefinida: false,
    canal: 'no_aplica',
    esObligatorio: false,
    descalificaSiSeOmite: false,
    consecuenciaOmision: null,
    orden: 10,
  },
  {
    tipo: 'presentacion_documentos_contrato',
    titulo: 'Presentación de documentos para la firma de contrato',
    fechaHora: '2027-01-14T00:00:00-04:00',
    tieneHoraDefinida: false,
    canal: 'no_aplica',
    esObligatorio: true,
    descalificaSiSeOmite: false,
    consecuenciaOmision:
      'Si al adjudicarse no se presenta la Garantía Adicional a la de Cumplimiento cuando corresponde, es error no subsanable.',
    orden: 11,
  },
  {
    tipo: 'formalizacion_contrato',
    titulo: 'Formalización del proceso: firma del contrato',
    fechaHora: '2027-01-25T00:00:00-04:00',
    tieneHoraDefinida: false,
    canal: 'no_aplica',
    esObligatorio: true,
    descalificaSiSeOmite: false,
    consecuenciaOmision:
      'Desde la suscripción corren 15 días calendario para solicitar el anticipo; pasado ese plazo se da por no solicitado.',
    orden: 12,
  },
  {
    tipo: 'entrega_definitiva',
    titulo: 'Entrega definitiva prevista',
    fechaHora: '2027-04-12T00:00:00-04:00',
    tieneHoraDefinida: false,
    canal: 'no_aplica',
    esObligatorio: false,
    descalificaSiSeOmite: false,
    consecuenciaOmision: null,
    orden: 13,
  },
] as const
