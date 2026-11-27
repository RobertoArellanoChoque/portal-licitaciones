CREATE TYPE "public"."alcance_convocatoria" AS ENUM('nacional', 'internacional');--> statement-breakpoint
CREATE TYPE "public"."base_calculo_garantia" AS ENUM('precio_referencial', 'monto_contrato', 'monto_anticipo', 'diferencia_umbral_85', 'monto_ejecucion_restante');--> statement-breakpoint
CREATE TYPE "public"."canal_plazo" AS ENUM('presencial', 'virtual', 'mixto', 'electronico', 'correo', 'no_aplica');--> statement-breakpoint
CREATE TYPE "public"."canal_presentacion" AS ENUM('electronico_rupe', 'fisico', 'mixto');--> statement-breakpoint
CREATE TYPE "public"."categoria_discrepancia" AS ENUM('numeracion_items', 'monto', 'plazo', 'puntaje', 'alcance', 'informacion_faltante');--> statement-breakpoint
CREATE TYPE "public"."categoria_formulario" AS ENUM('administrativo_legal', 'tecnico', 'economico');--> statement-breakpoint
CREATE TYPE "public"."categoria_riesgo" AS ENUM('tecnico', 'administrativo', 'financiero', 'plazo', 'descalificacion');--> statement-breakpoint
CREATE TYPE "public"."estado_consulta" AS ENUM('borrador', 'enviada', 'respondida', 'sin_respuesta', 'descartada');--> statement-breakpoint
CREATE TYPE "public"."estado_discrepancia" AS ENUM('detectada', 'consultada', 'resuelta', 'asumida');--> statement-breakpoint
CREATE TYPE "public"."estado_formulario" AS ENUM('pendiente', 'en_curso', 'listo', 'verificado', 'no_aplica');--> statement-breakpoint
CREATE TYPE "public"."estado_garantia" AS ENUM('no_requerida', 'pendiente', 'en_tramite', 'emitida', 'presentada', 'devuelta', 'ejecutada');--> statement-breakpoint
CREATE TYPE "public"."estado_licitacion" AS ENUM('borrador', 'vigente', 'en_evaluacion', 'adjudicada', 'desierta', 'anulada', 'contratada');--> statement-breakpoint
CREATE TYPE "public"."estado_plazo" AS ENUM('pendiente', 'cumplido', 'omitido', 'vencido', 'no_aplica');--> statement-breakpoint
CREATE TYPE "public"."estado_riesgo" AS ENUM('abierto', 'mitigado', 'aceptado', 'materializado', 'cerrado');--> statement-breakpoint
CREATE TYPE "public"."forma_adjudicacion" AS ENUM('por_el_total', 'por_items', 'por_lotes', 'por_tramos', 'por_paquetes');--> statement-breakpoint
CREATE TYPE "public"."metodo_seleccion" AS ENUM('calidad_propuesta_tecnica_costo', 'calidad', 'precio_evaluado_mas_bajo', 'presupuesto_fijo');--> statement-breakpoint
CREATE TYPE "public"."modalidad_contratacion" AS ENUM('licitacion_publica', 'anpe', 'contratacion_menor', 'contratacion_directa');--> statement-breakpoint
CREATE TYPE "public"."permanencia_equipo" AS ENUM('permanente', 'a_requerimiento');--> statement-breakpoint
CREATE TYPE "public"."severidad" AS ENUM('baja', 'media', 'alta', 'critica');--> statement-breakpoint
CREATE TYPE "public"."tipo_contratacion" AS ENUM('obras', 'bienes', 'servicios_generales', 'servicios_consultoria');--> statement-breakpoint
CREATE TYPE "public"."tipo_documento" AS ENUM('ficha_sicoes', 'dbc', 'enmienda_dbc', 'convocatoria', 'especificacion_tecnica', 'analisis_precios_unitarios', 'formulario', 'plano', 'estudio_suelos', 'acta', 'respuesta_consulta', 'otro');--> statement-breakpoint
CREATE TYPE "public"."tipo_garantia" AS ENUM('seriedad_propuesta', 'cumplimiento_contrato', 'adicional_cumplimiento', 'correcta_inversion_anticipo');--> statement-breakpoint
CREATE TYPE "public"."tipo_plazo" AS ENUM('publicacion', 'inspeccion_previa', 'consultas_escritas', 'reunion_aclaracion', 'aprobacion_dbc', 'presentacion_propuestas', 'subasta_electronica', 'acto_apertura', 'adjudicacion', 'presentacion_documentos_contrato', 'formalizacion_contrato', 'entrega_definitiva', 'otro');--> statement-breakpoint
CREATE TABLE "todos" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "documentos" (
	"id" serial PRIMARY KEY NOT NULL,
	"licitacion_id" integer NOT NULL,
	"tipo" "tipo_documento" NOT NULL,
	"titulo" text NOT NULL,
	"nombre_archivo" text NOT NULL,
	"nombre_original" text,
	"ruta_relativa" text NOT NULL,
	"ruta_extracto_texto" text,
	"sha256" text,
	"tamano_bytes" integer,
	"fecha_documento" date,
	"es_fuente_de_verdad" boolean DEFAULT false NOT NULL,
	"notas" text
);
--> statement-breakpoint
CREATE TABLE "entidades" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"codigo" text NOT NULL,
	"nivel" text,
	"departamento" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "entidades_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "licitaciones" (
	"id" serial PRIMARY KEY NOT NULL,
	"cuce" text NOT NULL,
	"numero" text NOT NULL,
	"convocatoria" text NOT NULL,
	"objeto" text NOT NULL,
	"entidad_id" integer NOT NULL,
	"tipo_contratacion" "tipo_contratacion" NOT NULL,
	"modalidad" "modalidad_contratacion" NOT NULL,
	"alcance" "alcance_convocatoria" NOT NULL,
	"metodo_seleccion" "metodo_seleccion" NOT NULL,
	"forma_adjudicacion" "forma_adjudicacion" NOT NULL,
	"estado" "estado_licitacion" DEFAULT 'borrador' NOT NULL,
	"precio_referencial" numeric(14, 2) NOT NULL,
	"moneda" text DEFAULT 'BOB' NOT NULL,
	"tipo_cambio" numeric(14, 4),
	"fecha_publicacion" date,
	"codigo_pac" text,
	"codigo_unspsc" text,
	"canal_presentacion" "canal_presentacion" NOT NULL,
	"tiene_subasta_electronica" boolean DEFAULT false NOT NULL,
	"umbral_garantia_adicional_pct" numeric(7, 4),
	"plazo_ejecucion_dias" integer,
	"validez_propuesta_dias" integer,
	"puntaje_tecnico_minimo" numeric(7, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "licitaciones_cuce_unique" UNIQUE("cuce")
);
--> statement-breakpoint
CREATE TABLE "composicion_precios" (
	"id" serial PRIMARY KEY NOT NULL,
	"licitacion_id" integer NOT NULL,
	"codigo" text NOT NULL,
	"concepto" text NOT NULL,
	"porcentaje" numeric(7, 4) NOT NULL,
	"base_calculo" text NOT NULL,
	"orden" integer NOT NULL,
	CONSTRAINT "composicion_precios_licitacion_codigo_uq" UNIQUE("licitacion_id","codigo")
);
--> statement-breakpoint
CREATE TABLE "equipo_requerido" (
	"id" serial PRIMARY KEY NOT NULL,
	"licitacion_id" integer NOT NULL,
	"descripcion" text NOT NULL,
	"unidad" text,
	"cantidad" numeric(14, 2) NOT NULL,
	"capacidad" text,
	"permanencia" "permanencia_equipo" NOT NULL,
	"notas" text
);
--> statement-breakpoint
CREATE TABLE "items_obra" (
	"id" serial PRIMARY KEY NOT NULL,
	"licitacion_id" integer NOT NULL,
	"codigo_canonico" text NOT NULL,
	"descripcion" text NOT NULL,
	"unidad" text NOT NULL,
	"cantidad" numeric(14, 2) NOT NULL,
	"precio_unitario" numeric(14, 2) NOT NULL,
	"parcial" numeric(14, 2) NOT NULL,
	"orden" integer NOT NULL,
	CONSTRAINT "items_obra_licitacion_codigo_uq" UNIQUE("licitacion_id","codigo_canonico")
);
--> statement-breakpoint
CREATE TABLE "items_obra_referencias" (
	"id" serial PRIMARY KEY NOT NULL,
	"item_obra_id" integer NOT NULL,
	"documento_id" integer NOT NULL,
	"numeracion_en_fuente" text NOT NULL,
	"ubicacion_en_fuente" text NOT NULL,
	"descripcion_en_fuente" text,
	CONSTRAINT "items_obra_ref_item_doc_ubic_uq" UNIQUE("item_obra_id","documento_id","ubicacion_en_fuente")
);
--> statement-breakpoint
CREATE TABLE "personal_requerido" (
	"id" serial PRIMARY KEY NOT NULL,
	"licitacion_id" integer NOT NULL,
	"cargo" text NOT NULL,
	"cantidad" integer NOT NULL,
	"formacion" text,
	"es_clave" boolean DEFAULT false NOT NULL,
	"exclusivo_del_proyecto" boolean DEFAULT false NOT NULL,
	"puntua_en_evaluacion" boolean DEFAULT false NOT NULL,
	"notas" text
);
--> statement-breakpoint
CREATE TABLE "criterios_puntaje" (
	"id" serial PRIMARY KEY NOT NULL,
	"licitacion_id" integer NOT NULL,
	"formulario_codigo" text NOT NULL,
	"numero" integer NOT NULL,
	"nombre" text NOT NULL,
	"puntaje_maximo" numeric(7, 2) NOT NULL,
	"puntaje_objetivo" numeric(7, 2),
	"puntaje_autoevaluado" numeric(7, 2),
	"notas" text,
	CONSTRAINT "criterios_puntaje_licitacion_form_num_uq" UNIQUE("licitacion_id","formulario_codigo","numero")
);
--> statement-breakpoint
CREATE TABLE "criterios_rangos" (
	"id" serial PRIMARY KEY NOT NULL,
	"criterio_id" integer NOT NULL,
	"descripcion" text NOT NULL,
	"multiplo_precio_referencial_desde" numeric(14, 4),
	"multiplo_precio_referencial_hasta" numeric(14, 4),
	"monto_equivalente" numeric(14, 2),
	"puntaje" numeric(7, 2) NOT NULL,
	"orden" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "errores_no_subsanables" (
	"id" serial PRIMARY KEY NOT NULL,
	"licitacion_id" integer NOT NULL,
	"numero" integer NOT NULL,
	"descripcion" text NOT NULL,
	"tolerancia_tipo" text NOT NULL,
	"tolerancia_valor" numeric(14, 4),
	"tolerancia_unidad" text,
	CONSTRAINT "errores_no_subsanables_licitacion_numero_uq" UNIQUE("licitacion_id","numero")
);
--> statement-breakpoint
CREATE TABLE "formularios" (
	"id" serial PRIMARY KEY NOT NULL,
	"licitacion_id" integer NOT NULL,
	"codigo" text NOT NULL,
	"nombre" text NOT NULL,
	"categoria" "categoria_formulario" NOT NULL,
	"es_obligatorio" boolean DEFAULT true NOT NULL,
	"ausencia_es_no_subsanable" boolean DEFAULT false NOT NULL,
	"estado" "estado_formulario" DEFAULT 'pendiente' NOT NULL,
	"responsable" text,
	"notas" text,
	CONSTRAINT "formularios_licitacion_codigo_uq" UNIQUE("licitacion_id","codigo")
);
--> statement-breakpoint
CREATE TABLE "garantias" (
	"id" serial PRIMARY KEY NOT NULL,
	"licitacion_id" integer NOT NULL,
	"tipo" "tipo_garantia" NOT NULL,
	"base_calculo" "base_calculo_garantia" NOT NULL,
	"porcentaje" numeric(7, 4) NOT NULL,
	"monto" numeric(14, 2),
	"vigencia_dias" integer,
	"tolerancia_monto_pct" numeric(7, 4),
	"tolerancia_plazo_dias" integer,
	"estado" "estado_garantia" DEFAULT 'pendiente' NOT NULL,
	"notas" text
);
--> statement-breakpoint
CREATE TABLE "plazos" (
	"id" serial PRIMARY KEY NOT NULL,
	"licitacion_id" integer NOT NULL,
	"tipo" "tipo_plazo" NOT NULL,
	"titulo" text NOT NULL,
	"fecha_hora" timestamp with time zone NOT NULL,
	"tiene_hora_definida" boolean DEFAULT true NOT NULL,
	"lugar" text,
	"canal" "canal_plazo" DEFAULT 'no_aplica' NOT NULL,
	"reunion_id" text,
	"reunion_codigo" text,
	"es_obligatorio" boolean DEFAULT false NOT NULL,
	"descalifica_si_se_omite" boolean DEFAULT false NOT NULL,
	"consecuencia_omision" text,
	"orden" integer NOT NULL,
	"estado" "estado_plazo" DEFAULT 'pendiente' NOT NULL,
	"notas" text
);
--> statement-breakpoint
CREATE TABLE "consultas" (
	"id" serial PRIMARY KEY NOT NULL,
	"licitacion_id" integer NOT NULL,
	"numero" integer NOT NULL,
	"texto" text NOT NULL,
	"estado" "estado_consulta" DEFAULT 'borrador' NOT NULL,
	"fecha_limite" timestamp with time zone NOT NULL,
	"fecha_envio" timestamp with time zone,
	"respuesta" text,
	"fecha_respuesta" timestamp with time zone,
	"documento_respuesta_id" integer,
	CONSTRAINT "consultas_licitacion_numero_uq" UNIQUE("licitacion_id","numero")
);
--> statement-breakpoint
CREATE TABLE "discrepancias" (
	"id" serial PRIMARY KEY NOT NULL,
	"licitacion_id" integer NOT NULL,
	"categoria" "categoria_discrepancia" NOT NULL,
	"titulo" text NOT NULL,
	"descripcion" text NOT NULL,
	"severidad" "severidad" NOT NULL,
	"estado" "estado_discrepancia" DEFAULT 'detectada' NOT NULL,
	"consulta_id" integer
);
--> statement-breakpoint
CREATE TABLE "riesgos" (
	"id" serial PRIMARY KEY NOT NULL,
	"licitacion_id" integer NOT NULL,
	"codigo" text NOT NULL,
	"categoria" "categoria_riesgo" NOT NULL,
	"titulo" text NOT NULL,
	"impacto" text,
	"mitigacion" text,
	"severidad" "severidad" NOT NULL,
	"estado" "estado_riesgo" DEFAULT 'abierto' NOT NULL,
	CONSTRAINT "riesgos_licitacion_codigo_uq" UNIQUE("licitacion_id","codigo")
);
--> statement-breakpoint
CREATE TABLE "contratos" (
	"id" serial PRIMARY KEY NOT NULL,
	"licitacion_id" integer NOT NULL,
	"monto_adjudicado" numeric(14, 2) NOT NULL,
	"fecha_suscripcion" date NOT NULL,
	"fecha_orden_proceder" date,
	"plazo_dias" integer NOT NULL,
	"anticipo_porcentaje_maximo" numeric(7, 4) NOT NULL,
	"anticipo_solicitado_hasta" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hitos_verificables" (
	"id" serial PRIMARY KEY NOT NULL,
	"contrato_id" integer,
	"licitacion_id" integer NOT NULL,
	"numero" integer NOT NULL,
	"plazo_dias" integer NOT NULL,
	"monto_declarado" numeric(14, 2) NOT NULL,
	"entregable" text NOT NULL,
	"item_obra_id" integer,
	CONSTRAINT "hitos_verificables_licitacion_numero_uq" UNIQUE("licitacion_id","numero")
);
--> statement-breakpoint
CREATE TABLE "modificaciones" (
	"id" serial PRIMARY KEY NOT NULL,
	"contrato_id" integer NOT NULL,
	"instrumento" text NOT NULL,
	"monto" numeric(14, 2) NOT NULL,
	"limite_porcentaje" numeric(7, 4) NOT NULL,
	"fecha_solicitud" date,
	"fecha_suscripcion" date
);
--> statement-breakpoint
CREATE TABLE "multas" (
	"id" serial PRIMARY KEY NOT NULL,
	"contrato_id" integer NOT NULL,
	"causa" text NOT NULL,
	"porcentaje" numeric(7, 4) NOT NULL,
	"monto" numeric(14, 2),
	"tope_acumulado_pct" numeric(7, 4),
	"fecha" date
);
--> statement-breakpoint
CREATE TABLE "planillas" (
	"id" serial PRIMARY KEY NOT NULL,
	"contrato_id" integer NOT NULL,
	"periodo" text NOT NULL,
	"monto" numeric(14, 2) NOT NULL,
	"fecha_remision_fiscal" date,
	"fecha_pago" date,
	"estado" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recepciones" (
	"id" serial PRIMARY KEY NOT NULL,
	"contrato_id" integer NOT NULL,
	"tipo" text NOT NULL,
	"fecha" date,
	"acta_documento_id" integer
);
--> statement-breakpoint
ALTER TABLE "documentos" ADD CONSTRAINT "documentos_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "licitaciones" ADD CONSTRAINT "licitaciones_entidad_id_entidades_id_fk" FOREIGN KEY ("entidad_id") REFERENCES "public"."entidades"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "composicion_precios" ADD CONSTRAINT "composicion_precios_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "equipo_requerido" ADD CONSTRAINT "equipo_requerido_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items_obra" ADD CONSTRAINT "items_obra_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items_obra_referencias" ADD CONSTRAINT "items_obra_referencias_item_obra_id_items_obra_id_fk" FOREIGN KEY ("item_obra_id") REFERENCES "public"."items_obra"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "items_obra_referencias" ADD CONSTRAINT "items_obra_referencias_documento_id_documentos_id_fk" FOREIGN KEY ("documento_id") REFERENCES "public"."documentos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_requerido" ADD CONSTRAINT "personal_requerido_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "criterios_puntaje" ADD CONSTRAINT "criterios_puntaje_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "criterios_rangos" ADD CONSTRAINT "criterios_rangos_criterio_id_criterios_puntaje_id_fk" FOREIGN KEY ("criterio_id") REFERENCES "public"."criterios_puntaje"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "errores_no_subsanables" ADD CONSTRAINT "errores_no_subsanables_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "formularios" ADD CONSTRAINT "formularios_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "garantias" ADD CONSTRAINT "garantias_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plazos" ADD CONSTRAINT "plazos_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consultas" ADD CONSTRAINT "consultas_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consultas" ADD CONSTRAINT "consultas_documento_respuesta_id_documentos_id_fk" FOREIGN KEY ("documento_respuesta_id") REFERENCES "public"."documentos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discrepancias" ADD CONSTRAINT "discrepancias_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discrepancias" ADD CONSTRAINT "discrepancias_consulta_id_consultas_id_fk" FOREIGN KEY ("consulta_id") REFERENCES "public"."consultas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "riesgos" ADD CONSTRAINT "riesgos_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contratos" ADD CONSTRAINT "contratos_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hitos_verificables" ADD CONSTRAINT "hitos_verificables_contrato_id_contratos_id_fk" FOREIGN KEY ("contrato_id") REFERENCES "public"."contratos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hitos_verificables" ADD CONSTRAINT "hitos_verificables_licitacion_id_licitaciones_id_fk" FOREIGN KEY ("licitacion_id") REFERENCES "public"."licitaciones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hitos_verificables" ADD CONSTRAINT "hitos_verificables_item_obra_id_items_obra_id_fk" FOREIGN KEY ("item_obra_id") REFERENCES "public"."items_obra"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "modificaciones" ADD CONSTRAINT "modificaciones_contrato_id_contratos_id_fk" FOREIGN KEY ("contrato_id") REFERENCES "public"."contratos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "multas" ADD CONSTRAINT "multas_contrato_id_contratos_id_fk" FOREIGN KEY ("contrato_id") REFERENCES "public"."contratos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "planillas" ADD CONSTRAINT "planillas_contrato_id_contratos_id_fk" FOREIGN KEY ("contrato_id") REFERENCES "public"."contratos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recepciones" ADD CONSTRAINT "recepciones_contrato_id_contratos_id_fk" FOREIGN KEY ("contrato_id") REFERENCES "public"."contratos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recepciones" ADD CONSTRAINT "recepciones_acta_documento_id_documentos_id_fk" FOREIGN KEY ("acta_documento_id") REFERENCES "public"."documentos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "documentos_licitacion_idx" ON "documentos" USING btree ("licitacion_id");--> statement-breakpoint
CREATE INDEX "licitaciones_entidad_idx" ON "licitaciones" USING btree ("entidad_id");--> statement-breakpoint
CREATE INDEX "equipo_requerido_licitacion_idx" ON "equipo_requerido" USING btree ("licitacion_id");--> statement-breakpoint
CREATE INDEX "items_obra_licitacion_idx" ON "items_obra" USING btree ("licitacion_id");--> statement-breakpoint
CREATE INDEX "items_obra_ref_documento_idx" ON "items_obra_referencias" USING btree ("documento_id");--> statement-breakpoint
CREATE INDEX "personal_requerido_licitacion_idx" ON "personal_requerido" USING btree ("licitacion_id");--> statement-breakpoint
CREATE INDEX "criterios_rangos_criterio_idx" ON "criterios_rangos" USING btree ("criterio_id");--> statement-breakpoint
CREATE INDEX "garantias_licitacion_idx" ON "garantias" USING btree ("licitacion_id");--> statement-breakpoint
CREATE INDEX "plazos_licitacion_fecha_idx" ON "plazos" USING btree ("licitacion_id","fecha_hora");--> statement-breakpoint
CREATE INDEX "discrepancias_licitacion_idx" ON "discrepancias" USING btree ("licitacion_id");--> statement-breakpoint
CREATE INDEX "contratos_licitacion_idx" ON "contratos" USING btree ("licitacion_id");--> statement-breakpoint
CREATE INDEX "hitos_verificables_contrato_idx" ON "hitos_verificables" USING btree ("contrato_id");--> statement-breakpoint
CREATE INDEX "modificaciones_contrato_idx" ON "modificaciones" USING btree ("contrato_id");--> statement-breakpoint
CREATE INDEX "multas_contrato_idx" ON "multas" USING btree ("contrato_id");--> statement-breakpoint
CREATE INDEX "planillas_contrato_idx" ON "planillas" USING btree ("contrato_id");--> statement-breakpoint
CREATE INDEX "recepciones_contrato_idx" ON "recepciones" USING btree ("contrato_id");