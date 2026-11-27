import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { asc, eq } from 'drizzle-orm'

import { db } from '#/db/index'
import { consultas, discrepancias, licitaciones, riesgos } from '#/db/schema'
import { formatearEnBolivia } from '#/lib/fecha'
import { etiquetar } from '#/lib/etiquetas'
import { ETIQUETA_ESTADO_PLAZO_CERRADO, InsigniaUrgencia, resolverPlazo } from '#/lib/plazo-ui'
import type { EstadoPlazo, ResultadoPlazo } from '#/domain/plazos'

// Route file name: the trailing underscore in `$cuce_` opts this route out of
// nesting under `$cuce.tsx`, so it renders inside the `/licitaciones` layout
// and the detail view does not need an <Outlet />.

// Runs on the server only. Returns the tender identity, its written questions
// (ordered by numero), the `consultas_escritas` plazo (deadline and destination
// address), the contradictions with the number of the question that raises
// them, and the risks. "Now" comes from the server so SSR and hydration agree.
const getRiesgos = createServerFn({ method: 'GET' })
  .validator((cuce: string) => cuce)
  .handler(async ({ data: cuce }) => {
    const licitacion = await db.query.licitaciones.findFirst({
      columns: { id: true, cuce: true, numero: true, objeto: true },
      where: eq(licitaciones.cuce, cuce),
    })
    if (!licitacion) return { ahora: new Date(), datos: null }

    const [filasConsultas, plazoConsultas, filasDiscrepancias, filasRiesgos] = await Promise.all([
      db.select().from(consultas).where(eq(consultas.licitacionId, licitacion.id)).orderBy(asc(consultas.numero)),
      db.query.plazos.findFirst({
        columns: { fechaHora: true, tieneHoraDefinida: true, estado: true, lugar: true },
        where: (p, { and, eq: igual }) =>
          and(igual(p.licitacionId, licitacion.id), igual(p.tipo, 'consultas_escritas')),
      }),
      db.query.discrepancias.findMany({
        where: eq(discrepancias.licitacionId, licitacion.id),
        with: { consulta: { columns: { numero: true } } },
        orderBy: asc(discrepancias.id),
      }),
      db.select().from(riesgos).where(eq(riesgos.licitacionId, licitacion.id)),
    ])

    return {
      ahora: new Date(),
      datos: {
        licitacion,
        consultas: filasConsultas,
        plazoConsultas: plazoConsultas ?? null,
        discrepancias: filasDiscrepancias,
        riesgos: filasRiesgos,
      },
    }
  })

export const Route = createFileRoute('/licitaciones/$cuce_/riesgos')({
  component: ConsultasYRiesgos,
  loader: async ({ params }) => {
    const resultado = await getRiesgos({ data: params.cuce })
    if (!resultado.datos) throw notFound()
    return { ahora: resultado.ahora, datos: resultado.datos }
  },
  notFoundComponent: LicitacionNoEncontrada,
})

// ---- Spanish labels for stored enum values --------------------------------

const ETIQUETA_ESTADO_CONSULTA: Record<string, string> = {
  borrador: 'Borrador',
  enviada: 'Enviada',
  respondida: 'Respondida',
  sin_respuesta: 'Sin respuesta',
  descartada: 'Descartada',
}

// States always listed in the count, even at zero: "how many are still borrador"
// is the question the team asks on 02/12.
const ESTADOS_CONSULTA_PRINCIPALES = ['borrador', 'enviada', 'respondida'] as const

const ETIQUETA_CATEGORIA_DISCREPANCIA: Record<string, string> = {
  numeracion_items: 'Numeración de ítems',
  monto: 'Monto',
  plazo: 'Plazo',
  puntaje: 'Puntaje',
  alcance: 'Alcance',
  informacion_faltante: 'Información faltante',
}

const ETIQUETA_ESTADO_DISCREPANCIA: Record<string, string> = {
  detectada: 'Detectada',
  consultada: 'Consultada',
  resuelta: 'Resuelta',
  asumida: 'Asumida',
}

const ETIQUETA_CATEGORIA_RIESGO: Record<string, string> = {
  tecnico: 'Técnico',
  administrativo: 'Administrativo',
  financiero: 'Financiero',
  plazo: 'Plazo',
  descalificacion: 'Descalificación',
}

const ETIQUETA_ESTADO_RIESGO: Record<string, string> = {
  abierto: 'Abierto',
  mitigado: 'Mitigado',
  aceptado: 'Aceptado',
  materializado: 'Materializado',
  cerrado: 'Cerrado',
}

const ETIQUETA_SEVERIDAD: Record<string, string> = {
  critica: 'Crítica',
  alta: 'Alta',
  media: 'Media',
  baja: 'Baja',
}

// Most serious first. The database enum is ordered the other way round
// (baja < ... < critica), so the order is explicit here and never relies on it.
const SEVERIDADES_DE_MAYOR_A_MENOR = ['critica', 'alta', 'media', 'baja'] as const

const RANGO_SEVERIDAD: Record<string, number> = Object.fromEntries(
  SEVERIDADES_DE_MAYOR_A_MENOR.map((s, i) => [s, SEVERIDADES_DE_MAYOR_A_MENOR.length - i]),
)

const ESTILO_SEVERIDAD: Record<string, string> = {
  critica: 'border-red-800 bg-red-700 text-white',
  alta: 'border-orange-600 bg-orange-500/20 text-orange-900 dark:text-orange-200',
  media: 'border-amber-500/60 bg-amber-500/15 text-amber-900 dark:text-amber-200',
  baja: 'border-[var(--line)] bg-[var(--chip-bg)] text-[var(--sea-ink-soft)]',
}

// ---- Small helpers ---------------------------------------------------------

function InsigniaSeveridad({ severidad }: { severidad: string }) {
  return (
    <span
      className={`inline-block rounded-md border px-2 py-0.5 text-xs font-bold ${
        ESTILO_SEVERIDAD[severidad] ?? ESTILO_SEVERIDAD.baja
      }`}
    >
      Severidad: {etiquetar(ETIQUETA_SEVERIDAD, severidad)}
    </span>
  )
}

function InsigniaEstado({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-md border border-[var(--line)] bg-[var(--chip-bg)] px-2 py-0.5 text-xs font-semibold text-[var(--sea-ink)]">
      {children}
    </span>
  )
}

function contarPor<T>(items: T[], clave: (item: T) => string): Map<string, number> {
  const conteo = new Map<string, number>()
  for (const item of items) conteo.set(clave(item), (conteo.get(clave(item)) ?? 0) + 1)
  return conteo
}

function dias(n: number): string {
  return `${n} ${n === 1 ? 'día' : 'días'}`
}

/** Headline of the deadline banner, from the domain's already-resolved urgency. */
function titularPlazo(r: ResultadoPlazo): string {
  if (r.tipo === 'cerrado') {
    return `Plazo de consultas: ${(ETIQUETA_ESTADO_PLAZO_CERRADO[r.estado] ?? r.estado).toLowerCase()}`
  }
  switch (r.urgencia) {
    case 'vencido':
      return 'El plazo para enviar consultas escritas ya venció'
    case 'hoy':
      return r.horasRestantes === undefined || r.horasRestantes === 0
        ? 'HOY vence el plazo: queda menos de 1 hora'
        : `HOY vence el plazo: ${r.horasRestantes === 1 ? 'queda 1 hora' : `quedan ${r.horasRestantes} horas`}`
    default:
      return `Faltan ${dias(r.diasRestantes)} para el cierre de consultas escritas`
  }
}

function estiloBanner(r: ResultadoPlazo): string {
  if (r.tipo === 'cerrado') return 'border-[var(--line)] bg-[var(--chip-bg)]'
  switch (r.urgencia) {
    case 'vencido':
    case 'hoy':
      return 'border-red-600 bg-red-500/15'
    case 'critico':
      return 'border-orange-600 bg-orange-500/15'
    case 'proximo':
      return 'border-amber-600 bg-amber-500/15'
    default:
      return 'border-emerald-600 bg-emerald-600/10'
  }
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

type Datos = NonNullable<Awaited<ReturnType<typeof getRiesgos>>['datos']>

function SeccionConsultas({ datos, ahora }: { datos: Datos; ahora: Date }) {
  const { consultas: lista, plazoConsultas } = datos

  // Prefer the real plazo (it carries the address); without it, fall back to the
  // deadline copied onto the questions so the warning never disappears.
  const plazo: {
    fechaHora: Date
    tieneHoraDefinida: boolean
    estado: EstadoPlazo
    lugar: string | null
  } | null =
    plazoConsultas ??
    (lista[0]
      ? { fechaHora: lista[0].fechaLimite, tieneHoraDefinida: true, estado: 'pendiente', lugar: null }
      : null)

  const resultado = plazo ? resolverPlazo(plazo, ahora) : null
  const conteo = contarPor(lista, (c) => c.estado)
  const estadosExtra = [...conteo.keys()].filter(
    (e) => !(ESTADOS_CONSULTA_PRINCIPALES as readonly string[]).includes(e),
  )
  const estadosMostrados = [...ESTADOS_CONSULTA_PRINCIPALES, ...estadosExtra]

  return (
    <section className="island-shell rounded-2xl p-5 sm:p-7" aria-labelledby="consultas">
      <p className="island-kicker mb-1">{datos.licitacion.numero}</p>
      <h2 id="consultas" className="display-title mb-1 text-2xl font-bold text-[var(--sea-ink)]">
        Consultas escritas a la entidad
      </h2>
      <p className="mt-0 mb-5 text-sm text-[var(--sea-ink-soft)]">
        Todas las fechas y horas están en hora de Bolivia (UTC-4), sin importar dónde se abra esta
        página.
      </p>

      {plazo && resultado ? (
        <div
          role="alert"
          className={`mb-5 rounded-xl border-2 p-4 sm:p-5 ${estiloBanner(resultado)}`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="m-0 text-xs font-bold tracking-wide text-[var(--sea-ink)] uppercase">
              Plazo para enviar consultas
            </p>
            <InsigniaUrgencia resultado={resultado} />
          </div>
          <p className="mt-1 mb-1 text-2xl font-bold text-[var(--sea-ink)]">{titularPlazo(resultado)}</p>
          <p className="m-0 text-lg font-semibold text-[var(--sea-ink)]">
            Vence: {formatearEnBolivia(plazo.fechaHora, { tieneHoraDefinida: plazo.tieneHoraDefinida })}
          </p>
          <p className="mt-2 mb-0 text-sm font-semibold text-[var(--sea-ink)]">
            Pasada esa hora ya no existe un canal formal para pedir una respuesta por escrito a la
            entidad.
          </p>
        </div>
      ) : (
        <p className="mb-5 rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] p-4 text-[var(--sea-ink-soft)]">
          Esta licitación no tiene cargado el plazo de consultas escritas.
        </p>
      )}

      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] p-4">
          <p className="island-kicker m-0">Dirección de envío</p>
          {plazo?.lugar ? (
            <p className="mt-1 mb-0 text-base font-bold break-all text-[var(--sea-ink)]">
              {plazo.lugar.includes('@') ? (
                <a href={`mailto:${plazo.lugar}`} className="text-[var(--lagoon-deep)]">
                  {plazo.lugar}
                </a>
              ) : (
                plazo.lugar
              )}
            </p>
          ) : (
            <p className="mt-1 mb-0 text-sm text-[var(--sea-ink-soft)]">
              El plazo no indica una dirección de envío.
            </p>
          )}
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] p-4">
          <p className="island-kicker m-0">Estado de las {lista.length} consultas</p>
          <ul className="mt-1 mb-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-sm text-[var(--sea-ink)]">
            {estadosMostrados.map((e) => (
              <li key={e}>
                <strong className="text-lg">{conteo.get(e) ?? 0}</strong>{' '}
                {etiquetar(ETIQUETA_ESTADO_CONSULTA, e).toLowerCase()}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {lista.length === 0 ? (
        <p className="m-0 text-[var(--sea-ink-soft)]">Esta licitación todavía no tiene consultas cargadas.</p>
      ) : (
        <ol className="m-0 grid list-none gap-4 p-0">
          {lista.map((c) => (
            <li
              key={c.id}
              id={`consulta-${c.numero}`}
              className="scroll-mt-4 rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="m-0 text-lg font-bold text-[var(--sea-ink)]">Consulta {c.numero}</h3>
                <InsigniaEstado>{etiquetar(ETIQUETA_ESTADO_CONSULTA, c.estado)}</InsigniaEstado>
              </div>
              <p className="mt-2 mb-2 text-base whitespace-pre-line text-[var(--sea-ink)]">{c.texto}</p>
              <p className="m-0 text-xs text-[var(--sea-ink-soft)]">
                Fecha límite: {formatearEnBolivia(c.fechaLimite)}
                {c.fechaEnvio !== null && <> · Enviada: {formatearEnBolivia(c.fechaEnvio)}</>}
              </p>
              {c.respuesta !== null && (
                <div role="note" className="mt-3 rounded-lg border-l-4 border-emerald-600 bg-emerald-600/10 p-3">
                  <p className="m-0 text-xs font-bold tracking-wide text-emerald-800 uppercase dark:text-emerald-300">
                    Respuesta de la entidad
                    {c.fechaRespuesta !== null && <> · {formatearEnBolivia(c.fechaRespuesta)}</>}
                  </p>
                  <p className="mt-1 mb-0 text-base whitespace-pre-line text-[var(--sea-ink)]">
                    {c.respuesta}
                  </p>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

function SeccionDiscrepancias({ datos }: { datos: Datos }) {
  const lista = datos.discrepancias
  const internas = lista.filter((d) => d.consulta === null).length

  return (
    <section className="island-shell rounded-2xl p-5 sm:p-7" aria-labelledby="discrepancias">
      <h2 id="discrepancias" className="display-title mb-1 text-2xl font-bold text-[var(--sea-ink)]">
        Contradicciones detectadas
      </h2>
      <p className="mt-0 mb-5 text-sm text-[var(--sea-ink-soft)]">
        {lista.length} {lista.length === 1 ? 'contradicción' : 'contradicciones'} entre los documentos
        de la licitación
        {internas > 0 && (
          <>
            : {lista.length - internas} se elevan a la entidad como consulta y {internas}{' '}
            {internas === 1 ? 'es una acción interna' : 'son acciones internas'} del equipo
          </>
        )}
        .
      </p>

      {lista.length === 0 ? (
        <p className="m-0 text-[var(--sea-ink-soft)]">No se detectaron contradicciones.</p>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0">
          {lista.map((d) => {
            const numeroConsulta = d.consulta?.numero ?? null
            const interna = numeroConsulta === null
            return (
              <li
                key={d.id}
                className={`rounded-xl border p-4 ${
                  interna
                    ? 'border-2 border-violet-600 bg-violet-500/10'
                    : 'border-[var(--line)] bg-[var(--chip-bg)]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="m-0 text-xs font-bold text-[var(--sea-ink-soft)]">
                    {etiquetar(ETIQUETA_CATEGORIA_DISCREPANCIA, d.categoria)}
                  </p>
                  <p className="m-0 flex flex-wrap gap-2">
                    <InsigniaSeveridad severidad={d.severidad} />
                    <InsigniaEstado>{etiquetar(ETIQUETA_ESTADO_DISCREPANCIA, d.estado)}</InsigniaEstado>
                  </p>
                </div>
                <h3 className="mt-1 mb-1 text-lg font-bold text-[var(--sea-ink)]">{d.titulo}</h3>
                <p className="mt-0 mb-3 text-base text-[var(--sea-ink)]">{d.descripcion}</p>

                {interna ? (
                  <div role="note" className="rounded-lg border-l-4 border-violet-600 bg-violet-500/15 p-3">
                    <p className="m-0 text-xs font-bold tracking-wide text-violet-900 uppercase dark:text-violet-200">
                      Acción interna · no es una consulta a la entidad
                    </p>
                    <p className="mt-1 mb-0 text-base font-semibold text-[var(--sea-ink)]">
                      Es una tarea del equipo: no hay consulta que enviar a la entidad. Alguien tiene
                      que hacerla por su cuenta; el detalle de qué hacer está en la descripción de
                      arriba.
                    </p>
                  </div>
                ) : (
                  <p className="m-0 text-sm text-[var(--sea-ink)]">
                    Se eleva a la entidad en la{' '}
                    <a
                      href={`#consulta-${numeroConsulta}`}
                      className="font-bold text-[var(--lagoon-deep)]"
                    >
                      Consulta {numeroConsulta}
                    </a>
                    .
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function SeccionRiesgos({ datos }: { datos: Datos }) {
  const lista = datos.riesgos
  const porSeveridad = contarPor(lista, (r) => r.severidad)

  // Group by categoria; within a group, most serious first and then by code
  // ("B.2" before "B.10": numeric-aware comparison).
  const grupos = new Map<string, typeof lista>()
  for (const r of lista) grupos.set(r.categoria, [...(grupos.get(r.categoria) ?? []), r])
  const gruposOrdenados = [...grupos.entries()]
    .map(([categoria, items]) => ({
      categoria,
      items: [...items].sort(
        (a, b) =>
          (RANGO_SEVERIDAD[b.severidad] ?? 0) - (RANGO_SEVERIDAD[a.severidad] ?? 0) ||
          a.codigo.localeCompare(b.codigo, 'es', { numeric: true }),
      ),
    }))
    // Groups with more critical risks come first, then more high ones, and so on.
    .sort((a, b) => {
      for (const s of SEVERIDADES_DE_MAYOR_A_MENOR) {
        const diferencia =
          b.items.filter((r) => r.severidad === s).length -
          a.items.filter((r) => r.severidad === s).length
        if (diferencia !== 0) return diferencia
      }
      return etiquetar(ETIQUETA_CATEGORIA_RIESGO, a.categoria).localeCompare(
        etiquetar(ETIQUETA_CATEGORIA_RIESGO, b.categoria),
        'es',
      )
    })

  return (
    <section className="island-shell rounded-2xl p-5 sm:p-7" aria-labelledby="riesgos">
      <h2 id="riesgos" className="display-title mb-1 text-2xl font-bold text-[var(--sea-ink)]">
        Riesgos
      </h2>
      <p className="mt-0 mb-4 text-sm text-[var(--sea-ink-soft)]">
        {lista.length} {lista.length === 1 ? 'riesgo registrado' : 'riesgos registrados'}, agrupados por
        categoría. Las categorías con más riesgos críticos aparecen primero.
      </p>

      {lista.length === 0 ? (
        <p className="m-0 text-[var(--sea-ink-soft)]">Esta licitación todavía no tiene riesgos cargados.</p>
      ) : (
        <>
          <div className="mb-5 grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] p-4">
              <p className="island-kicker m-0">Por severidad</p>
              <ul className="mt-2 mb-0 flex list-none flex-wrap gap-2 p-0">
                {SEVERIDADES_DE_MAYOR_A_MENOR.map((s) => (
                  <li
                    key={s}
                    className={`rounded-md border px-2 py-1 text-sm font-bold ${ESTILO_SEVERIDAD[s]}`}
                  >
                    {etiquetar(ETIQUETA_SEVERIDAD, s)}: {porSeveridad.get(s) ?? 0}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] p-4">
              <p className="island-kicker m-0">Por categoría (críticos entre paréntesis)</p>
              <ul className="mt-2 mb-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-sm text-[var(--sea-ink)]">
                {gruposOrdenados.map((g) => {
                  const criticos = g.items.filter((r) => r.severidad === 'critica').length
                  return (
                    <li key={g.categoria}>
                      {etiquetar(ETIQUETA_CATEGORIA_RIESGO, g.categoria)}:{' '}
                      <strong>{g.items.length}</strong>
                      {criticos > 0 && (
                        <span className="font-bold text-red-700 dark:text-red-300"> ({criticos} crítica{criticos === 1 ? '' : 's'})</span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>

          <div className="grid gap-6">
            {gruposOrdenados.map((g) => (
              <div key={g.categoria}>
                <h3 className="mt-0 mb-3 text-lg font-bold text-[var(--sea-ink)]">
                  {etiquetar(ETIQUETA_CATEGORIA_RIESGO, g.categoria)}{' '}
                  <span className="text-sm font-semibold text-[var(--sea-ink-soft)]">
                    · {g.items.length} {g.items.length === 1 ? 'riesgo' : 'riesgos'}
                  </span>
                </h3>
                <ul className="m-0 grid list-none gap-3 p-0">
                  {g.items.map((r) => (
                    <li
                      key={r.id}
                      className={`rounded-xl border p-4 ${
                        r.severidad === 'critica'
                          ? 'border-2 border-red-700 bg-red-500/10'
                          : 'border-[var(--line)] bg-[var(--chip-bg)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="m-0 text-sm font-bold text-[var(--sea-ink-soft)]">
                          <code>{r.codigo}</code>
                        </p>
                        <p className="m-0 flex flex-wrap gap-2">
                          <InsigniaSeveridad severidad={r.severidad} />
                          <InsigniaEstado>{etiquetar(ETIQUETA_ESTADO_RIESGO, r.estado)}</InsigniaEstado>
                        </p>
                      </div>
                      <h4 className="mt-1 mb-2 text-base font-bold text-[var(--sea-ink)]">{r.titulo}</h4>
                      <dl className="m-0 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                        <div>
                          <dt className="island-kicker">Impacto</dt>
                          <dd className="m-0 mt-1 text-[var(--sea-ink)]">{r.impacto ?? 'No definido'}</dd>
                        </div>
                        <div>
                          <dt className="island-kicker">Mitigación</dt>
                          <dd className="m-0 mt-1 text-[var(--sea-ink)]">{r.mitigacion ?? 'No definida'}</dd>
                        </div>
                      </dl>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

function ConsultasYRiesgos() {
  const { ahora, datos } = Route.useLoaderData()
  const { cuce } = Route.useParams()

  return (
    <div className="grid gap-6">
      <nav aria-label="Navegación de la licitación">
        <Link
          to="/licitaciones/$cuce"
          params={{ cuce }}
          className="text-sm font-semibold text-[var(--lagoon-deep)]"
        >
          ← Volver a la ficha de {datos.licitacion.numero}
        </Link>
      </nav>
      <SeccionConsultas datos={datos} ahora={ahora} />
      <SeccionDiscrepancias datos={datos} />
      <SeccionRiesgos datos={datos} />
    </div>
  )
}
