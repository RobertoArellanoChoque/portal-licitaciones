import { Link, createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { and, asc, count, eq, gte } from 'drizzle-orm'

import { db } from '#/db/index'
import { entidades, licitaciones, plazos } from '#/db/schema'
import { estadoDePlazo } from '#/domain/plazos'
import type { ResultadoPlazo } from '#/domain/plazos'
import { formatearBs, formatearEnBolivia } from '#/lib/fecha'

// Runs on the server only. Returns the tenders with their entity, the number of
// plazos still pendiente and the next upcoming plazo of each one.
const getLicitaciones = createServerFn({ method: 'GET' }).handler(async () => {
  const ahora = new Date()

  const filas = await db
    .select({
      id: licitaciones.id,
      cuce: licitaciones.cuce,
      numero: licitaciones.numero,
      objeto: licitaciones.objeto,
      entidad: entidades.nombre,
      precioReferencial: licitaciones.precioReferencial,
      estado: licitaciones.estado,
      plazosPendientes: count(plazos.id),
    })
    .from(licitaciones)
    .innerJoin(entidades, eq(entidades.id, licitaciones.entidadId))
    .leftJoin(
      plazos,
      and(eq(plazos.licitacionId, licitaciones.id), eq(plazos.estado, 'pendiente')),
    )
    .groupBy(licitaciones.id, entidades.id)
    .orderBy(asc(licitaciones.id))

  // Day-only plazos are stored at Bolivia midnight, so "later today" would be
  // excluded by an instant comparison: look one day back and let estadoDePlazo
  // decide what is still open.
  const desde = new Date(ahora.getTime() - 24 * 60 * 60 * 1000)
  const pendientes = await db
    .select({
      licitacionId: plazos.licitacionId,
      titulo: plazos.titulo,
      fechaHora: plazos.fechaHora,
      tieneHoraDefinida: plazos.tieneHoraDefinida,
      estado: plazos.estado,
    })
    .from(plazos)
    .where(and(eq(plazos.estado, 'pendiente'), gte(plazos.fechaHora, desde)))
    .orderBy(asc(plazos.fechaHora), asc(plazos.orden))

  return { ahora, filas, pendientes }
})

export const Route = createFileRoute('/licitaciones/')({
  component: ListadoLicitaciones,
  loader: async () => await getLicitaciones(),
})

const ETIQUETA_ESTADO: Record<string, string> = {
  borrador: 'Borrador',
  vigente: 'Vigente',
  en_evaluacion: 'En evaluación',
  adjudicada: 'Adjudicada',
  desierta: 'Desierta',
  anulada: 'Anulada',
  contratada: 'Contratada',
}

/**
 * Urgency of a plazo. A day-only plazo has no real time: once its placeholder
 * instant passed on the same Bolivian day it is still "hoy", not "vencido".
 */
function resolverPlazo(
  plazo: { fechaHora: Date; tieneHoraDefinida: boolean; estado: 'pendiente' },
  ahora: Date,
): ResultadoPlazo {
  const r = estadoDePlazo({ fechaHora: plazo.fechaHora, ahora, estado: plazo.estado })
  if (
    !plazo.tieneHoraDefinida &&
    r.tipo === 'abierto' &&
    r.urgencia === 'vencido' &&
    r.diasRestantes === 0
  ) {
    return { tipo: 'abierto', urgencia: 'hoy', diasRestantes: 0 }
  }
  return r
}

const ESTILO_URGENCIA: Record<string, string> = {
  vencido: 'border-red-500/50 bg-red-500/15 text-red-800 dark:text-red-300',
  hoy: 'border-red-500/60 bg-red-500/20 text-red-800 dark:text-red-300',
  critico: 'border-orange-500/50 bg-orange-500/15 text-orange-800 dark:text-orange-300',
  proximo: 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300',
  holgado: 'border-emerald-600/40 bg-emerald-600/10 text-emerald-800 dark:text-emerald-300',
}

function textoUrgencia(r: ResultadoPlazo & { tipo: 'abierto' }): string {
  const dias = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`
  switch (r.urgencia) {
    case 'vencido':
      return 'Vencido'
    case 'hoy':
      return r.horasRestantes !== undefined ? `Hoy · faltan ${r.horasRestantes} h` : 'Hoy'
    case 'critico':
      return `Crítico · faltan ${dias(r.diasRestantes)}`
    case 'proximo':
      return `Próximo · faltan ${dias(r.diasRestantes)}`
    case 'holgado':
      return `Con holgura · faltan ${dias(r.diasRestantes)}`
  }
}

function InsigniaUrgencia({ resultado }: { resultado: ResultadoPlazo }) {
  if (resultado.tipo === 'cerrado') return null
  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${ESTILO_URGENCIA[resultado.urgencia]}`}
    >
      {textoUrgencia(resultado)}
    </span>
  )
}

function ListadoLicitaciones() {
  const { ahora, filas, pendientes } = Route.useLoaderData()

  if (filas.length === 0) {
    return (
      <section className="island-shell rounded-2xl p-8 text-center">
        <h2 className="display-title mb-2 text-2xl font-bold text-[var(--sea-ink)]">
          Todavía no hay licitaciones cargadas
        </h2>
        <p className="m-0 text-[var(--sea-ink-soft)]">
          Cuando se cargue una licitación aparecerá aquí con su cronograma y sus alertas.
        </p>
      </section>
    )
  }

  return (
    <ul className="m-0 grid list-none gap-4 p-0">
      {filas.map((fila) => {
        const siguiente = pendientes
          .filter((p) => p.licitacionId === fila.id)
          .map((p) => ({
            ...p,
            estado: 'pendiente' as const,
            resultado: resolverPlazo({ ...p, estado: 'pendiente' }, ahora),
          }))
          // Overdue ones are not "upcoming"; a day-only plazo due today still is.
          .find((p) => p.resultado.tipo === 'abierto' && p.resultado.urgencia !== 'vencido')

        return (
          <li key={fila.id} className="island-shell rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="island-kicker mb-1">{fila.numero}</p>
                <h2 className="m-0 text-lg font-bold text-[var(--sea-ink)]">
                  <Link
                    to="/licitaciones/$cuce"
                    params={{ cuce: fila.cuce }}
                    className="text-[var(--sea-ink)] no-underline hover:underline"
                  >
                    {fila.objeto}
                  </Link>
                </h2>
                <p className="mt-1 mb-0 text-sm text-[var(--sea-ink-soft)]">{fila.entidad}</p>
              </div>
              <span className="rounded-full border border-[var(--chip-line)] bg-[var(--chip-bg)] px-3 py-1 text-xs font-bold text-[var(--sea-ink)]">
                {ETIQUETA_ESTADO[fila.estado] ?? fila.estado}
              </span>
            </div>

            <dl className="mt-4 mb-0 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="island-kicker">Precio referencial</dt>
                <dd className="m-0 mt-1 font-bold text-[var(--sea-ink)]">
                  {formatearBs(fila.precioReferencial)}
                </dd>
              </div>
              <div>
                <dt className="island-kicker">Plazos pendientes</dt>
                <dd className="m-0 mt-1 font-bold text-[var(--sea-ink)]">{fila.plazosPendientes}</dd>
              </div>
              <div>
                <dt className="island-kicker">Próximo plazo</dt>
                <dd className="m-0 mt-1 text-[var(--sea-ink)]">
                  {siguiente ? (
                    <>
                      <span className="block font-bold">{siguiente.titulo}</span>
                      <span className="block">
                        {formatearEnBolivia(siguiente.fechaHora, {
                          tieneHoraDefinida: siguiente.tieneHoraDefinida,
                        })}
                      </span>
                      <InsigniaUrgencia resultado={siguiente.resultado} />
                    </>
                  ) : (
                    <span className="text-[var(--sea-ink-soft)]">Sin plazos próximos</span>
                  )}
                </dd>
              </div>
            </dl>

            <p className="mt-4 mb-0 text-sm">
              <Link
                to="/licitaciones/$cuce"
                params={{ cuce: fila.cuce }}
                className="font-semibold text-[var(--lagoon-deep)]"
              >
                Ver ficha y cronograma · CUCE {fila.cuce}
              </Link>
            </p>
          </li>
        )
      })}
    </ul>
  )
}
