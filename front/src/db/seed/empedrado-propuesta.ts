/**
 * Proposal-side data of LPN N° 011/2026: forms, non-waivable errors, the C-2
 * scoring matrix, guarantees, written questions, risks, required staff and
 * equipment, verifiable milestones and the detected contradictions.
 *
 * Transcribed from the DBC (numerals 17-29 and 38-39) and Form C-2.
 * Amounts are strings so PostgreSQL `numeric` keeps them exact.
 */

export const formularios = [
  { codigo: 'A-1', nombre: 'Presentación de propuesta (declaración jurada)', categoria: 'administrativo_legal', esObligatorio: true, ausenciaEsNoSubsanable: true },
  { codigo: 'A-2a', nombre: 'Identificación del proponente — empresa individual', categoria: 'administrativo_legal', esObligatorio: true, ausenciaEsNoSubsanable: true, notas: 'Excluyente con A-2b según la forma de participación.' },
  { codigo: 'A-2b', nombre: 'Identificación del proponente — Asociación Accidental', categoria: 'administrativo_legal', esObligatorio: false, ausenciaEsNoSubsanable: true, notas: 'Sólo si se participa en Asociación Accidental.' },
  { codigo: 'A-3', nombre: 'Experiencia general de la empresa', categoria: 'tecnico', esObligatorio: true, ausenciaEsNoSubsanable: true },
  { codigo: 'A-4', nombre: 'Experiencia específica de la empresa (obras similares)', categoria: 'tecnico', esObligatorio: true, ausenciaEsNoSubsanable: true },
  { codigo: 'A-5', nombre: 'Hoja de vida del Director y del Residente de Obra', categoria: 'tecnico', esObligatorio: true, ausenciaEsNoSubsanable: true },
  { codigo: 'A-6', nombre: 'Hoja de vida de especialistas asignados', categoria: 'tecnico', esObligatorio: false, ausenciaEsNoSubsanable: true, notas: 'Cuando corresponda.' },
  { codigo: 'A-7', nombre: 'Equipo mínimo comprometido para la obra', categoria: 'tecnico', esObligatorio: true, ausenciaEsNoSubsanable: true },
  { codigo: 'A-8', nombre: 'Cronograma de ejecución de la obra', categoria: 'tecnico', esObligatorio: true, ausenciaEsNoSubsanable: true, notas: 'Debe identificar UNA ÚNICA RUTA CRÍTICA. Es un punto donde se descalifica por forma.' },
  { codigo: 'A-9', nombre: 'Cronograma de movilización de equipo', categoria: 'tecnico', esObligatorio: true, ausenciaEsNoSubsanable: true },
  { codigo: 'A-10', nombre: 'Empleos adicionales generados (margen de preferencia)', categoria: 'tecnico', esObligatorio: false, ausenciaEsNoSubsanable: true, notas: 'Única excepción a la regla de ausencia: sólo es obligatorio si se solicita el margen de preferencia por generación de empleo. Si se solicita y falta, es error no subsanable.' },
  { codigo: 'A-11', nombre: 'Resumen de Información Financiera', categoria: 'administrativo_legal', esObligatorio: true, ausenciaEsNoSubsanable: true },
  { codigo: 'B-5', nombre: 'Cronograma de desembolsos', categoria: 'economico', esObligatorio: true, ausenciaEsNoSubsanable: true },
  { codigo: 'C-1', nombre: 'Metodología de trabajo: organigrama, métodos constructivos y número de frentes', categoria: 'tecnico', esObligatorio: true, ausenciaEsNoSubsanable: true },
  { codigo: 'C-2', nombre: 'Condiciones adicionales (30 puntos)', categoria: 'tecnico', esObligatorio: true, ausenciaEsNoSubsanable: true },
] as const

/** The nine sudden-death errors of numeral 8 of the DBC. */
export const erroresNoSubsanables = [
  { numero: 1, descripcion: 'Ausencia de cualquier formulario solicitado en el DBC, con la única excepción del A-10 cuando no se solicita el margen de preferencia.', toleranciaTipo: 'ninguna' },
  { numero: 2, descripcion: 'No presentar la Garantía de Seriedad de Propuesta o no registrar el depósito bancario.', toleranciaTipo: 'ninguna' },
  { numero: 3, descripcion: 'Garantía de Seriedad emitida erróneamente o depósito realizado erróneamente.', toleranciaTipo: 'ninguna' },
  { numero: 4, descripcion: 'Garantía girada por un monto menor al solicitado.', toleranciaTipo: 'monto', toleranciaValor: '0.1000', toleranciaUnidad: 'porcentaje' },
  { numero: 5, descripcion: 'Garantía girada por un plazo menor al solicitado.', toleranciaTipo: 'plazo', toleranciaValor: '2.0000', toleranciaUnidad: 'dias_calendario' },
  { numero: 6, descripcion: 'Garantía presentada en fotocopia simple.', toleranciaTipo: 'ninguna' },
  { numero: 7, descripcion: 'Ausencia del Formulario A-10 habiendo solicitado el margen de preferencia por generación de empleo.', toleranciaTipo: 'ninguna' },
  { numero: 8, descripcion: 'Que el margen de preferencia solicitado sea distinto al calculado por la Comisión de Calificación. Se registra con dos decimales, sin redondear.', toleranciaTipo: 'ninguna' },
  { numero: 9, descripcion: 'No presentar la Garantía Adicional a la de Cumplimiento de Contrato al adjudicarse, cuando corresponde.', toleranciaTipo: 'ninguna' },
] as const

/**
 * The C-2 matrix: 30 points across 5 criteria. Ranges are expressed as
 * multiples of the reference price (Bs 2.282.796,61), which is how the DBC
 * states them. `montoEquivalente` is the resulting amount, kept for display.
 *
 * Criterion 5 carries the documented gap: >=5 mejoras scores 4, "entre 3 y 2"
 * scores 3, 1 mejora scores 2 -- and FOUR mejoras falls in no range at all.
 * That hole is written question 7, not something to guess.
 */
export const criteriosPuntaje = [
  {
    numero: 1,
    nombre: 'Experiencia general de la empresa',
    puntajeMaximo: 5,
    notas: 'Cuentan todas las obras civiles de construcción. Respaldo: únicamente Acta de Recepción Definitiva.',
    rangos: [
      { descripcion: '10 o más veces el precio referencial', multiploDesde: '10.0000', montoEquivalente: '22827966.10', puntaje: 5, orden: 1 },
      { descripcion: 'Entre 4 y 9 veces el precio referencial', multiploDesde: '4.0000', multiploHasta: '9.0000', montoEquivalente: '9131186.44', puntaje: 3, orden: 2 },
      { descripcion: '3 veces el precio referencial', multiploDesde: '3.0000', multiploHasta: '3.0000', montoEquivalente: '6848389.83', puntaje: 1, orden: 3 },
    ],
  },
  {
    numero: 2,
    nombre: 'Experiencia específica de la empresa',
    puntajeMaximo: 5,
    notas: 'Sólo obras similares: empedrados, adoquinados, cunetas, aceras y cordones. Respaldo: Acta de Recepción Definitiva.',
    rangos: [
      { descripcion: '6 o más veces el precio referencial', multiploDesde: '6.0000', montoEquivalente: '13696779.66', puntaje: 5, orden: 1 },
      { descripcion: '4 veces el precio referencial', multiploDesde: '4.0000', multiploHasta: '4.0000', montoEquivalente: '9131186.44', puntaje: 3, orden: 2 },
      { descripcion: '2 veces el precio referencial', multiploDesde: '2.0000', multiploHasta: '2.0000', montoEquivalente: '4565593.22', puntaje: 1, orden: 3 },
    ],
  },
  {
    numero: 3,
    nombre: 'Experiencia del Director de Obra (Ingeniero Civil)',
    puntajeMaximo: 8,
    notas: 'Experiencia general 4 pts (formación máx 2 + obras máx 2) y específica 4 pts. Se computa desde el Título en Provisión Nacional y el registro SIB. En trabajos simultáneos cuenta sólo el de mayor jerarquía.',
    rangos: [
      { descripcion: 'Específica: 3 o más veces el precio referencial en obras similares', multiploDesde: '3.0000', puntaje: 4, orden: 1 },
      { descripcion: 'Específica: entre 1 y 2 veces el precio referencial', multiploDesde: '1.0000', multiploHasta: '2.0000', puntaje: 2, orden: 2 },
      { descripcion: 'General, obras: 5 o más veces el precio referencial', multiploDesde: '5.0000', puntaje: 2, orden: 3 },
      { descripcion: 'General, obras: entre 1 y 4 veces el precio referencial', multiploDesde: '1.0000', multiploHasta: '4.0000', puntaje: 1, orden: 4 },
      { descripcion: 'General, formación: maestrías en área vías y carreteras', puntaje: 2, orden: 5 },
      { descripcion: 'General, formación: diplomados en área vías y carreteras', puntaje: 1, orden: 6 },
    ],
  },
  {
    numero: 4,
    nombre: 'Experiencia del Residente de Obra (Ingeniero Civil)',
    puntajeMaximo: 8,
    notas: 'Mismos requisitos de cómputo que el Director. Debe estar a tiempo completo y en obra; está prohibido presentar profesionales que cumplan funciones en otros proyectos.',
    rangos: [
      { descripcion: 'Específica: 2 o más veces el precio referencial en obras similares', multiploDesde: '2.0000', puntaje: 4, orden: 1 },
      { descripcion: 'Específica: entre 0,5 y 1 vez el precio referencial', multiploDesde: '0.5000', multiploHasta: '1.0000', puntaje: 2, orden: 2 },
      { descripcion: 'General, obras: 3 o más veces el precio referencial', multiploDesde: '3.0000', puntaje: 2, orden: 3 },
      { descripcion: 'General, obras: 2 veces el precio referencial', multiploDesde: '2.0000', multiploHasta: '2.0000', puntaje: 1, orden: 4 },
      { descripcion: 'General, formación: maestrías en área vías y carreteras', puntaje: 2, orden: 5 },
      { descripcion: 'General, formación: diplomados en área vías y carreteras', puntaje: 1, orden: 6 },
    ],
  },
  {
    numero: 5,
    nombre: 'Mejoras a la propuesta técnica',
    puntajeMaximo: 4,
    notas: 'El criterio más barato de maximizar: 4 puntos por redactar 5 mejoras concretas que no aumenten el costo. ATENCIÓN: el caso de 4 mejoras no está contemplado en ningún rango. Es la consulta escrita N° 7.',
    rangos: [
      { descripcion: '5 o más mejoras', multiploDesde: '5.0000', puntaje: 4, orden: 1 },
      { descripcion: 'Entre 2 y 3 mejoras', multiploDesde: '2.0000', multiploHasta: '3.0000', puntaje: 3, orden: 2 },
      { descripcion: '1 mejora', multiploDesde: '1.0000', multiploHasta: '1.0000', puntaje: 2, orden: 3 },
    ],
  },
] as const

export const garantias = [
  { tipo: 'seriedad_propuesta', baseCalculo: 'precio_referencial', porcentaje: '1.0000', monto: '22827.97', vigenciaDias: 90, toleranciaMontoPct: '0.1000', toleranciaPlazoDias: 2, estado: 'pendiente', notas: 'Vigencia = validez de la propuesta (60 días) + 30. Renovable, irrevocable y de ejecución inmediata, a nombre del GAM Tarija. Alternativa: depósito bancario a Banco Unión S.A. cuenta 10000006038265. Elegir una sola opción. Devolución: 5 días hábiles desde el hecho que la libera.' },
  { tipo: 'cumplimiento_contrato', baseCalculo: 'monto_contrato', porcentaje: '7.0000', estado: 'no_requerida', notas: 'Para la suscripción del contrato. Sustituible por el 7% del monto de ejecución restante (con 80% de avance pasa a ser 1,4% del total). Devolución: 10 días calendario desde el Acta de Recepción Definitiva.' },
  { tipo: 'adicional_cumplimiento', baseCalculo: 'diferencia_umbral_85', porcentaje: '100.0000', estado: 'no_requerida', notas: 'Sólo si la propuesta adjudicada queda por debajo de Bs 1.940.377,12 (85% del referencial). Monto = diferencia entre ese umbral y la propuesta. No presentarla al adjudicarse es error no subsanable.' },
  { tipo: 'correcta_inversion_anticipo', baseCalculo: 'monto_anticipo', porcentaje: '100.0000', estado: 'no_requerida', notas: 'Anticipo opcional, máximo 20% del contrato, a solicitud expresa dentro de 15 días calendario de la suscripción o se da por no solicitado. Si se otorga, la Orden de Proceder no puede emitirse antes del desembolso total.' },
] as const

/** The eight written questions, due 2026-12-02 18:00. */
export const consultas = [
  { numero: 1, estado: 'borrador', texto: 'Se solicita uniformar la numeración de ítems entre el cuadro de Volúmenes de Obra, las Especificaciones Técnicas (índice y cuerpo) y el cuadro de Hitos Verificables, dado que el Hito 2 hace referencia a un "Ítem N° 8 — Empedrado" que en el cuadro de volúmenes corresponde al Ítem N° 5.' },
  { numero: 2, estado: 'borrador', texto: 'Se solicita confirmar el alcance del Hito 1: el monto consignado (Bs 467.788,74) corresponde exactamente a la suma de los ítems 1, 2, 3 y 4, y no al Ítem N° 4 (Bs 287.985,83). ¿Debe entenderse que el Hito 1 comprende la ejecución al 100% de los ítems 1 al 4 en 23 días calendario?' },
  { numero: 3, estado: 'borrador', texto: 'Se solicita confirmar que el Hito 2 corresponde a la conclusión del 100% de la obra y que su monto (Bs 2.282.796,61) es acumulado.' },
  { numero: 4, estado: 'borrador', texto: 'Se solicita la provisión de los planos del proyecto (planta general, cortes transversales típicos, detalles de cunetas, cordón cuneta y cordón de sujeción), referenciados en las Especificaciones Técnicas.' },
  { numero: 5, estado: 'borrador', texto: 'Se solicita la provisión del estudio de suelos y los valores de CBR de diseño considerados para el ítem Subrasante Mejorada, en razón de la cláusula que obliga al Contratista a proponer la modificación de la estructura si los CBR resultaran menores a los de diseño.' },
  { numero: 6, estado: 'borrador', texto: 'Se solicita aclarar si los ensayos de laboratorio (Proctor Modificado, densidad in situ, abrasión Los Ángeles, resistencia H21) son a cargo del Contratista y, en tal caso, bajo qué ítem se consideran, dado que no figuran en el cuadro de Volúmenes de Obra.' },
  { numero: 7, estado: 'borrador', texto: 'Se solicita aclarar el puntaje aplicable en el Criterio 5 del Formulario C-2 (Mejoras a la Propuesta Técnica) en el caso de ofertar 4 mejoras, supuesto no contemplado en los rangos establecidos.' },
  { numero: 8, estado: 'borrador', texto: 'Se solicita confirmar si se otorgará anticipo en el presente proceso y, en caso afirmativo, el porcentaje máximo aplicable.' },
] as const

export const riesgos = [
  { codigo: 'B.1', categoria: 'tecnico', severidad: 'alta', estado: 'abierto', titulo: 'CBR menor al de diseño en subrasante', impacto: 'La especificación obliga al contratista a proponer reemplazo de material. Sobrecosto no previsto en el ítem que vale el 12,6% del contrato.', mitigacion: 'Pedir los estudios de suelos y CBR en la inspección previa. Si no existen, consultarlo por escrito (consulta 5).' },
  { codigo: 'B.1b', categoria: 'tecnico', severidad: 'critica', estado: 'abierto', titulo: 'Roca dura excluida de contrato modificatorio', impacto: 'La especificación declara el suelo de excavación "tipo común" y excluye contrato modificatorio si emerge roca dura, salvo volumen "muy considerable", término no definido. El riesgo de excavación queda íntegramente del lado del contratista, agravado porque no asistir a la inspección previa equivale a aceptar las condiciones.', mitigacion: 'Ir a la inspección previa del 01/12 y verificar el terreno. Consultar por escrito qué se entiende por "volumen muy considerable".' },
  { codigo: 'B.2', categoria: 'plazo', severidad: 'alta', estado: 'abierto', titulo: 'Época de lluvias', impacto: 'Con contrato formalizado el 25/01/2027, los 75 días calendario caen en pleno verano tarijeño. Afecta excavación, compactación y curado de hormigones.', mitigacion: 'Modelar el cronograma con días de lluvia y documentar eventos compensables desde el día 1.' },
  { codigo: 'B.3', categoria: 'tecnico', severidad: 'critica', estado: 'abierto', titulo: 'Disponibilidad de piedra estaquilla conforme', impacto: 'Exige abrasión Los Ángeles ≤ 40%, diámetro ≤ 15 cm y sin ángulos. Es el 59,5% del contrato.', mitigacion: 'Asegurar cantera o río y hacer el ensayo de abrasión antes de ofertar. Cotizar flete real.' },
  { codigo: 'B.4', categoria: 'financiero', severidad: 'media', estado: 'abierto', titulo: 'Ensayos de laboratorio no pagados como ítem', impacto: 'Costo indirecto en un APU que sólo modela 5% de gastos generales.', mitigacion: 'Presupuestarlo en gastos generales y convertirlo en una de las mejoras del C-2.' },
  { codigo: 'B.5', categoria: 'tecnico', severidad: 'alta', estado: 'abierto', titulo: 'Prohibición de subcontratar', impacto: 'No se puede tercerizar nada, ni hormigones ni movimiento de suelos. Todo con recursos propios o alquiler de equipo con operador bajo responsabilidad directa.', mitigacion: 'Verificar capacidad propia real de los 8 ítems, en particular empedrado y H21.' },
  { codigo: 'B.6', categoria: 'administrativo', severidad: 'alta', estado: 'abierto', titulo: 'Equipo y personal exclusivos para este proyecto', impacto: 'El GAMT declara que habrá proyectos simultáneos, por lo que frentes, personal y equipos deben ser individuales e independientes. No se puede reutilizar nada de otras obras del GAMT.', mitigacion: 'Inventariar equipo y profesionales libres antes de comprometerlos en los formularios A-5 y A-7.' },
  { codigo: 'C.1', categoria: 'descalificacion', severidad: 'critica', estado: 'abierto', titulo: 'Margen de preferencia mal calculado', impacto: 'Descalificación automática si el margen solicitado difiere del calculado por la Comisión. Se registra con dos decimales sin redondear.', mitigacion: 'Si se solicita, recalcularlo dos veces y revisar la fórmula del A-10 al pie de la letra. Ante cualquier duda, no solicitarlo.' },
  { codigo: 'C.2', categoria: 'descalificacion', severidad: 'critica', estado: 'abierto', titulo: 'Falta de un solo formulario', impacto: 'Error no subsanable: descalificación directa.', mitigacion: 'Checklist de formularios firmado por dos personas distintas antes de enviar.' },
  { codigo: 'C.3', categoria: 'descalificacion', severidad: 'alta', estado: 'abierto', titulo: 'Garantía con monto o plazo menor al requerido', impacto: 'Tolerancias: 0,1% en monto y 2 días calendario en plazo. Excederlas es error no subsanable.', mitigacion: 'Girar la garantía por Bs 22.828 redondos y con vigencia de 95 a 100 días para tener colchón.' },
  { codigo: 'C.4', categoria: 'descalificacion', severidad: 'alta', estado: 'abierto', titulo: 'Experiencia respaldada sólo con Actas de Recepción Definitiva', impacto: 'Contratos, subcontratos y certificados de trabajo no sirven para acreditar experiencia.', mitigacion: 'Inventariar hoy qué Actas se tienen realmente en mano.' },
  { codigo: 'C.5', categoria: 'descalificacion', severidad: 'alta', estado: 'abierto', titulo: 'Personal clave ocupado en otro proyecto', impacto: 'Está terminantemente prohibido presentar profesionales que cumplan funciones en otros proyectos. Además, la sustitución de personal clave evaluado tiene multa del 0,02% por evento, con tope del 0,04%.', mitigacion: 'Confirmar por escrito con cada profesional su disponibilidad exclusiva y que no figura en otras propuestas.' },
  { codigo: 'C.6', categoria: 'descalificacion', severidad: 'media', estado: 'abierto', titulo: 'Cronograma sin una única ruta crítica identificada', impacto: 'Es una exigencia formal verificable del Formulario A-8. Se descalifica por forma.', mitigacion: 'Entregar el A-8 con la ruta crítica marcada explícitamente.' },
  { codigo: 'C.7', categoria: 'descalificacion', severidad: 'media', estado: 'abierto', titulo: 'Carga en RUPE a última hora o depósito tardío', impacto: 'La propuesta queda fuera si no ingresa en plazo.', mitigacion: 'Cargar el 15 o 16/12. Si se va por depósito, hacerlo con más de 2 horas de margen.' },
  { codigo: 'D.1', categoria: 'financiero', severidad: 'alta', estado: 'abierto', titulo: 'Utilidad modelada del 5% sobre 5% de gastos generales', impacto: 'Estrecho para 75 días con personal exclusivo a tiempo completo, equipo dedicado, computadora a transferir y ensayos no pagados.', mitigacion: 'Rearmar los APU con costos propios y verificar si la obra cierra, antes de la subasta.' },
  { codigo: 'D.2', categoria: 'financiero', severidad: 'critica', estado: 'abierto', titulo: 'Subasta electrónica', impacto: 'Cualquier baja sale directo de la utilidad.', mitigacion: 'Definir el precio piso antes del 17/12 y no improvisar durante la subasta.' },
  { codigo: 'D.3', categoria: 'financiero', severidad: 'media', estado: 'abierto', titulo: 'Garantía adicional bajo el umbral del 85%', impacto: 'Ofertar por debajo de Bs 1.940.377,12 exige garantía adicional por la diferencia.', mitigacion: 'Tener línea de garantía disponible para ese monto adicional.' },
  { codigo: 'D.4', categoria: 'financiero', severidad: 'alta', estado: 'abierto', titulo: 'Pago a 45 días con fondos de coparticipación tributaria', impacto: 'Necesidad de capital de trabajo. El flujo depende de transferencias del TGN al municipio, que es el factor típico de atraso en planillas.', mitigacion: 'El anticipo de hasta 20% (Bs ~456.559) alivia, pero se solicita dentro de 15 días de la firma o se pierde.' },
] as const

export const personalRequerido = [
  { cargo: 'Director de Obra', cantidad: 1, formacion: 'Ingeniero Civil', esClave: true, exclusivoDelProyecto: true, puntuaEnEvaluacion: true, notas: 'Aporta 8 de los 30 puntos del C-2. Tiempo completo y en obra. Cargos válidos para acreditar: Superintendente, Director, Fiscal y Supervisor de Obras.' },
  { cargo: 'Residente de Obra', cantidad: 1, formacion: 'Ingeniero Civil', esClave: true, exclusivoDelProyecto: true, puntuaEnEvaluacion: true, notas: 'Aporta 8 de los 30 puntos del C-2. Tiempo completo y en obra. Admite además Residente de Obra y Residente de Supervisión.' },
  { cargo: 'Personal de apoyo en formación', cantidad: 1, formacion: 'Ingeniero Civil con menos de 5 años desde el Título en Provisión Nacional', esClave: false, exclusivoDelProyecto: false, puntuaEnEvaluacion: false, notas: 'Obligatorio ofertar, con Registro SIB actualizado, pero no puntúa y su incumplimiento no es causal de descalificación.' },
  { cargo: 'Alarife', cantidad: 1, esClave: false, exclusivoDelProyecto: false, puntuaEnEvaluacion: false },
  { cargo: 'Albañil', cantidad: 4, esClave: false, exclusivoDelProyecto: false, puntuaEnEvaluacion: false },
  { cargo: 'Ayudante', cantidad: 8, esClave: false, exclusivoDelProyecto: false, puntuaEnEvaluacion: false },
  { cargo: 'Chofer', cantidad: 3, esClave: false, exclusivoDelProyecto: false, puntuaEnEvaluacion: false },
  { cargo: 'Operador', cantidad: 3, esClave: false, exclusivoDelProyecto: false, puntuaEnEvaluacion: false },
  { cargo: 'Peón', cantidad: 2, esClave: false, exclusivoDelProyecto: false, puntuaEnEvaluacion: false },
  { cargo: 'Topógrafo', cantidad: 1, esClave: false, exclusivoDelProyecto: false, puntuaEnEvaluacion: false },
] as const

export const equipoRequerido = [
  { descripcion: 'Equipo topográfico', unidad: 'pza', cantidad: 1, permanencia: 'permanente' },
  { descripcion: 'Motoniveladora', unidad: 'pza', cantidad: 1, permanencia: 'permanente' },
  { descripcion: 'Pala cargadora', unidad: 'pza', cantidad: 1, permanencia: 'permanente' },
  { descripcion: 'Rodillo liso', unidad: 'pza', cantidad: 1, permanencia: 'permanente' },
  { descripcion: 'Volqueta', unidad: 'pza', cantidad: 1, capacidad: '≥ 10 Ton', permanencia: 'permanente' },
  { descripcion: 'Cisterna', unidad: 'pza', cantidad: 1, capacidad: '≥ 5.000 lts', permanencia: 'permanente' },
  { descripcion: 'Mezcladora', unidad: 'pza', cantidad: 2, capacidad: '≥ 160 lts', permanencia: 'a_requerimiento' },
  { descripcion: 'Rodillo compactador', unidad: 'pza', cantidad: 2, capacidad: '≥ 5,5 HP', permanencia: 'a_requerimiento' },
] as const

/**
 * The two verifiable milestones, used to compute morosity penalties. They are
 * stored with the amounts AS DECLARED by the DBC, contradictions included:
 * fixing them here would hide the very problem the questions address.
 */
export const hitosVerificables = [
  { numero: 1, plazoDias: 23, montoDeclarado: '467788.74', entregable: 'Ejecución física al 100% del ÍTEM N° 4 — SUBRASANTE MEJORADA', itemCodigoCanonico: '4' },
  { numero: 2, plazoDias: 75, montoDeclarado: '2282796.61', entregable: 'Ejecución física al 100% del ITEM Nº8.- EMPEDRADO', itemCodigoCanonico: '5' },
] as const

/** Contradictions between sources. Domain data, not load errors. */
export const discrepancias = [
  {
    categoria: 'numeracion_items',
    severidad: 'alta',
    estado: 'detectada',
    consultaNumero: 1,
    titulo: 'Tres numeraciones de ítems distintas entre documentos',
    descripcion: 'El cuadro de volúmenes y los APU numeran el empedrado como 5, cunetas 6, cordón cuneta 7 y cordón de sujeción 8. El índice de las especificaciones técnicas corre esa numeración: cunetas 7, cordón cuneta 8 y cordón de sujeción 9. El cuadro de hitos verificables llama al empedrado "ítem N° 8", número que en el cuadro de volúmenes pertenece al cordón de sujeción. De esta numeración depende la verificación de hitos y el cálculo de multas por morosidad.',
  },
  {
    categoria: 'monto',
    severidad: 'critica',
    estado: 'detectada',
    consultaNumero: 2,
    titulo: 'El monto del Hito 1 no corresponde al ítem que declara',
    descripcion: 'El Hito 1 exige la ejecución al 100% del ítem 4 (Subrasante mejorada) a los 23 días por Bs 467.788,74, pero el ítem 4 vale Bs 287.985,83. El monto declarado coincide exactamente con la suma de los ítems 1+2+3+4 (17.791,12 + 133.249,95 + 28.761,84 + 287.985,83 = 467.788,74). Si el hito comprende los cuatro ítems, implica ejecutar toda la plataforma de 12.799,37 m² —replanteo, 2.979,65 m³ de excavación, relleno y subrasante compactada y ensayada— en 23 días calendario, de los cuales 10 pueden irse en movilización. Es el riesgo de plazo más fuerte del contrato.',
  },
  {
    categoria: 'monto',
    severidad: 'media',
    estado: 'detectada',
    consultaNumero: 3,
    titulo: 'El Hito 2 declara el monto total del contrato',
    descripcion: 'El Hito 2 (75 días) declara Bs 2.282.796,61 para la "ejecución física al 100% del ítem N° 8 — Empedrado", pero ese monto es el precio referencial completo, no el valor del empedrado (Bs 1.358.531,93). Corresponde confirmar que el hito es la conclusión del 100% de la obra y que el monto es acumulado.',
  },
  {
    categoria: 'puntaje',
    severidad: 'media',
    estado: 'detectada',
    consultaNumero: 7,
    titulo: 'El Criterio 5 del C-2 no contempla el caso de 4 mejoras',
    descripcion: 'El criterio otorga 4 puntos por 5 o más mejoras, 3 puntos por "entre 3 y 2" y 2 puntos por 1 mejora. Ofertar exactamente 4 mejoras no cae en ningún rango definido.',
  },
  {
    categoria: 'informacion_faltante',
    severidad: 'alta',
    estado: 'detectada',
    consultaNumero: 4,
    titulo: 'Los planos del proyecto no fueron publicados',
    descripcion: 'Las especificaciones técnicas los referencian constantemente ("según los planos", "corte transversal típico", detalles de cunetas, cordón cuneta y cordón de sujeción), pero la entidad no los incluyó en la documentación publicada.',
  },
  {
    categoria: 'informacion_faltante',
    severidad: 'alta',
    estado: 'detectada',
    consultaNumero: 5,
    titulo: 'No hay estudio de suelos ni CBR de diseño',
    descripcion: 'La especificación del ítem 4 obliga al Contratista a proponer la modificación de la estructura si los CBR reales resultan menores a los de diseño. Sin el CBR de diseño ese riesgo no se puede valorar.',
  },
  {
    categoria: 'puntaje',
    severidad: 'alta',
    estado: 'detectada',
    titulo: 'Las fórmulas del numeral 27 no son legibles por conversión a texto',
    descripcion: 'Las fórmulas y los pesos del puntaje económico frente al técnico están en campos de ecuación de Word y salen vacíos al convertir el DBC a texto. Lo confirmado por texto es sólo: mínimo 70 puntos técnicos o descalificación, el C-2 aporta 30 puntos, y el total es la suma del económico más el técnico (Formulario V-4). Define cuánto conviene bajar el precio en la subasta. Es acción interna, no consulta: abrir el .docx en Word y transcribirlas.',
  },
] as const
