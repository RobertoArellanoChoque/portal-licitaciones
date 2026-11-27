import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { eq } from 'drizzle-orm'

import { db } from '#/db/index'
import { licitaciones } from '#/db/schema'
import { formatearDiaCalendario, formatearEnBolivia } from '#/lib/fecha'
import { ETIQUETA_ESTADO } from '#/lib/etiquetas'
import { calcularPorcentajeDeMonto, formatearBs } from '#/lib/moneda'
import { InsigniaUrgencia, resolverPlazo } from '#/lib/plazo-ui'

// Runs on the server only. Returns the tender with its entity and every plazo
// ordered by `orden`, plus the server's "now" so SSR and hydration agree.
const getLicitacion = createServerFn({ method: 'GET' })
  .validator((cuce: string) => cuce)
  .handler(async ({ data: cuce }) => {
    const licitacion = await db.query.licitaciones.findFirst({
      where: eq(licitaciones.cuce, cuce),
      with: {
        entidad: true,
        plazos: { orderBy: (p, { asc }) => [asc(p.orden)] },
      },
    })
    return { ahora: new Date(), licitacion: licitacion ?? null }
  })

export const Route = createFileRoute('/licitaciones/$cuce')({
  component: DetalleLicitacion,
  loader: async ({ params }) => {
    const datos = await getLicitacion({ data: params.cuce })
    if (!datos.licitacion) throw notFound()
    return { ahora: datos.ahora, licitacion: datos.licitacion }
  },
  notFoundComponent: LicitacionNoEncontrada,
})

// ---- Spanish labels for stored enum values --------------------------------


const ETIQUETA_MODALIDAD: Record<string, string> = {
  licitacion_publica: 'Licitación pública',
  anpe: 'Apoyo nacional a la producción y empleo (ANPE)',
  contratacion_menor: 'Contratación menor',
  contratacion_directa: 'Contratación directa',
}

const ETIQUETA_ALCANCE: Record<string, string> = {
  nacional: 'Nacional',
  internacional: 'Internacional',
}

const ETIQUETA_METODO: Record<string, string> = {
  calidad_propuesta_tecnica_costo: 'Calidad, propuesta técnica y costo',
  calidad: 'Calidad',
  precio_evaluado_mas_bajo: 'Precio evaluado más bajo',
  presupuesto_fijo: 'Presupuesto fijo',
}

const ETIQUETA_FORMA: Record<string, string> = {
  por_el_total: 'Por el total',
  por_items: 'Por ítems',
  por_lotes: 'Por lotes',
  por_tramos: 'Por tramos',
  por_paquetes: 'Por paquetes',
}

const ETIQUETA_CANAL_PRESENTACION: Record<string, string> = {
  electronico_rupe: 'Electrónico, vía RUPE',
  fisico: 'Físico',
  mixto: 'Mixto',
}

const ETIQUETA_CANAL_PLAZO: Record<string, string> = {
  presencial: 'Presencial',
  virtual: 'Virtual',
  mixto: 'Mixto (presencial y virtual)',
  electronico: 'Electrónico',
  correo: 'Correo',
  no_aplica: 'No aplica',
}

// ---- Small helpers ---------------------------------------------------------

/** "85.0000" -> "85", "70.50" -> "70,5": text only, decimal comma, no trailing zeros. */
function numeroLimpio(numeric: string): string {
  const sinCeros = numeric.includes('.') ? numeric.replace(/0+$/, '').replace(/\.$/, '') : numeric
  return sinCeros.replace('.', ',')
}

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="island-kicker">{etiqueta}</dt>
      <dd className="m-0 mt-1 text-[var(--sea-ink)]">{children}</dd>
    </div>
  )
}

// ---- Views -------------------------------------------------------------------

function LicitacionNoEncontrada() {
  return (
    <section className="island-shell rounded-2xl p-8 text-center">
      <h2 className="display-title mb-2 text-2xl font-bold text-[var(--sea-ink)]">
        Licitación no encontrada
      </h2>
      <p className="mb-4 text-[var(--sea-ink-soft)]">
        No existe ninguna licitación con ese CUCE.
      </p>
      <Link to="/licitaciones" className="font-semibold text-[var(--lagoon-deep)]">
        Volver al listado
      </Link>
    </section>
  )
}

function DetalleLicitacion() {
  const { ahora, licitacion: l } = Route.useLoaderData()

  const umbral =
    l.umbralGarantiaAdicionalPct !== null
      ? calcularPorcentajeDeMonto(l.precioReferencial, l.umbralGarantiaAdicionalPct)
      : null

  return (
    <div className="grid gap-6">
      {/* Without these links the sibling routes are unreachable by navigation,
          since they are non-nested and render no shared tab bar. */}
      <nav className="flex flex-wrap gap-3" aria-label="Secciones de la licitación">
        <Link
          to="/licitaciones/$cuce/propuesta"
          params={{ cuce: l.cuce }}
          className="rounded-full border border-[rgba(50,143,151,0.3)] bg-[rgba(79,184,178,0.14)] px-4 py-2 text-sm font-semibold text-[var(--lagoon-deep)] no-underline transition hover:-translate-y-0.5"
        >
          Propuesta y puntaje
        </Link>
        <Link
          to="/licitaciones/$cuce/riesgos"
          params={{ cuce: l.cuce }}
          className="rounded-full border border-[rgba(50,143,151,0.3)] bg-[rgba(79,184,178,0.14)] px-4 py-2 text-sm font-semibold text-[var(--lagoon-deep)] no-underline transition hover:-translate-y-0.5"
        >
          Consultas y riesgos
        </Link>
      </nav>

      {/* FICHA ------------------------------------------------------------ */}
      <section className="island-shell rounded-2xl p-5 sm:p-7" aria-labelledby="ficha">
        <p className="island-kicker mb-1">{l.numero}</p>
        <h2 id="ficha" className="display-title mb-1 text-2xl font-bold text-[var(--sea-ink)]">
          Ficha del proceso
        </h2>
        <p className="mt-0 mb-5 text-base text-[var(--sea-ink-soft)]">{l.objeto}</p>

        <dl className="m-0 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <Dato etiqueta="CUCE">
            <code>{l.cuce}</code>
          </Dato>
          <Dato etiqueta="Número">{l.numero}</Dato>
          <Dato etiqueta="Convocatoria">{l.convocatoria}</Dato>
          <Dato etiqueta="Entidad convocante">{l.entidad.nombre}</Dato>
          <Dato etiqueta="Modalidad">{ETIQUETA_MODALIDAD[l.modalidad] ?? l.modalidad}</Dato>
          <Dato etiqueta="Alcance">{ETIQUETA_ALCANCE[l.alcance] ?? l.alcance}</Dato>
          <Dato etiqueta="Método de selección">
            {ETIQUETA_METODO[l.metodoSeleccion] ?? l.metodoSeleccion}
          </Dato>
          <Dato etiqueta="Forma de adjudicación">
            {ETIQUETA_FORMA[l.formaAdjudicacion] ?? l.formaAdjudicacion}
          </Dato>
          <Dato etiqueta="Estado">{ETIQUETA_ESTADO[l.estado] ?? l.estado}</Dato>
          <Dato etiqueta="Fecha de publicación">
            {l.fechaPublicacion ? formatearDiaCalendario(l.fechaPublicacion) : 'Sin publicar'}
          </Dato>
          <Dato etiqueta="Plazo de ejecución">
            {l.plazoEjecucionDias !== null ? `${l.plazoEjecucionDias} días calendario` : 'No definido'}
          </Dato>
          <Dato etiqueta="Validez de la propuesta">
            {l.validezPropuestaDias !== null ? `${l.validezPropuestaDias} días` : 'No definida'}
          </Dato>
          <Dato etiqueta="Puntaje técnico mínimo">
            {l.puntajeTecnicoMinimo !== null
              ? `${numeroLimpio(l.puntajeTecnicoMinimo)} puntos (por debajo se descalifica)`
              : 'No aplica'}
          </Dato>
          <Dato etiqueta="Canal de presentación">
            {ETIQUETA_CANAL_PRESENTACION[l.canalPresentacion] ?? l.canalPresentacion}
          </Dato>
          <Dato etiqueta="Subasta electrónica">{l.tieneSubastaElectronica ? 'Sí' : 'No'}</Dato>
        </dl>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] p-4">
            <p className="island-kicker m-0">Precio referencial</p>
            <p className="mt-1 mb-0 text-2xl font-bold text-[var(--sea-ink)]">
              {formatearBs(l.precioReferencial)}
            </p>
          </div>
          <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-4">
            <p className="island-kicker m-0">
              Umbral del {l.umbralGarantiaAdicionalPct !== null ? numeroLimpio(l.umbralGarantiaAdicionalPct) : '—'} %
            </p>
            {umbral !== null ? (
              <>
                <p className="mt-1 mb-1 text-2xl font-bold text-[var(--sea-ink)]">
                  {formatearBs(umbral)}
                </p>
                <p className="m-0 text-sm text-[var(--sea-ink)]">
                  Si la propuesta adjudicada queda por debajo de este monto, se exige una{' '}
                  <strong>garantía adicional</strong> de cumplimiento de contrato.
                </p>
              </>
            ) : (
              <p className="mt-1 mb-0 text-sm text-[var(--sea-ink-soft)]">
                Este proceso no define umbral de garantía adicional.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* CRONOGRAMA ------------------------------------------------------- */}
      <section className="island-shell rounded-2xl p-5 sm:p-7" aria-labelledby="cronograma">
        <h2 id="cronograma" className="display-title mb-1 text-2xl font-bold text-[var(--sea-ink)]">
          Cronograma
        </h2>
        <p className="mt-0 mb-5 text-sm text-[var(--sea-ink-soft)]">
          Todas las fechas y horas están en hora de Bolivia (UTC-4), sin importar dónde se abra esta
          página.
        </p>

        {l.plazos.length === 0 ? (
          <p className="m-0 text-[var(--sea-ink-soft)]">Esta licitación todavía no tiene plazos cargados.</p>
        ) : (
          <ol className="m-0 grid list-none gap-4 p-0">
            {l.plazos.map((p) => {
              const resultado = resolverPlazo(p, ahora)
              return (
                <li
                  key={p.id}
                  className="rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="m-0 text-xs font-bold text-[var(--sea-ink-soft)]">
                        Actividad {p.orden}
                      </p>
                      <h3 className="m-0 text-lg font-bold text-[var(--sea-ink)]">{p.titulo}</h3>
                      <p className="mt-1 mb-0 text-base font-semibold text-[var(--sea-ink)]">
                        {formatearEnBolivia(p.fechaHora, {
                          tieneHoraDefinida: p.tieneHoraDefinida,
                        })}
                      </p>
                      {!p.tieneHoraDefinida && (
                        <p className="m-0 text-xs text-[var(--sea-ink-soft)]">
                          Solo se fija el día; la hora no está definida.
                        </p>
                      )}
                    </div>
                    <InsigniaUrgencia resultado={resultado} />
                  </div>

                  {(p.esObligatorio || p.descalificaSiSeOmite) && (
                    <p className="mt-3 mb-0 flex flex-wrap gap-2">
                      {p.esObligatorio && (
                        <span className="rounded-md border-2 border-amber-600 bg-amber-500/10 px-2 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                          Obligatorio
                        </span>
                      )}
                      {p.descalificaSiSeOmite && (
                        <span className="rounded-md bg-red-700 px-2 py-0.5 text-xs font-bold text-white">
                          ⚠ Descalifica si se omite
                        </span>
                      )}
                    </p>
                  )}

                  {p.consecuenciaOmision !== null && (
                    <div
                      role="note"
                      className="mt-3 rounded-lg border-l-4 border-red-600 bg-red-500/10 p-3"
                    >
                      <p className="m-0 text-xs font-bold tracking-wide text-red-800 uppercase dark:text-red-300">
                        Si se omite
                      </p>
                      <p className="mt-1 mb-0 text-base font-semibold text-[var(--sea-ink)]">
                        {p.consecuenciaOmision}
                      </p>
                    </div>
                  )}

                  <dl className="mt-3 mb-0 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                    {p.lugar !== null && <Dato etiqueta="Lugar">{p.lugar}</Dato>}
                    {p.canal !== 'no_aplica' && (
                      <Dato etiqueta="Canal">{ETIQUETA_CANAL_PLAZO[p.canal] ?? p.canal}</Dato>
                    )}
                    {p.reunionId !== null && (
                      <Dato etiqueta="ID de reunión Zoom">{p.reunionId}</Dato>
                    )}
                    {p.reunionCodigo !== null && (
                      <Dato etiqueta="Código de acceso Zoom">{p.reunionCodigo}</Dato>
                    )}
                  </dl>
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </div>
  )
}
