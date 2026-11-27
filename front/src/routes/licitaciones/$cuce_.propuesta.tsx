import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { eq } from 'drizzle-orm'

import { db } from '#/db/index'
import { licitaciones } from '#/db/schema'
import { PUNTAJE_MAXIMO_C2, puntajeDeCriterio } from '#/domain/puntaje'
import { formatearBs } from '#/lib/moneda'

// Runs on the server only. Returns the tender with its proposal checklist, its
// non-waivable errors and the C-2 scoring matrix (criteria with their ranges).
// No date is shown on this screen, so nothing here needs the S7 helpers.
const getPropuesta = createServerFn({ method: 'GET' })
  .validator((cuce: string) => cuce)
  .handler(async ({ data: cuce }) => {
    const licitacion = await db.query.licitaciones.findFirst({
      where: eq(licitaciones.cuce, cuce),
      columns: { cuce: true, numero: true, objeto: true, puntajeTecnicoMinimo: true },
      with: {
        formularios: true,
        erroresNoSubsanables: { orderBy: (e, { asc }) => [asc(e.numero)] },
        criteriosPuntaje: {
          orderBy: (c, { asc }) => [asc(c.numero)],
          with: { rangos: { orderBy: (r, { asc }) => [asc(r.orden)] } },
        },
      },
    })
    if (!licitacion) return { licitacion: null }
    // Natural order by code (A-1, A-2a, A-2b, A-3 ... A-10, A-11, B-5, C-1):
    // a plain SQL text sort would put A-10 before A-2a. The locale is explicit
    // so the order never depends on the host.
    const formularios = [...licitacion.formularios].sort((a, b) =>
      a.codigo.localeCompare(b.codigo, 'es', { numeric: true }),
    )
    return { licitacion: { ...licitacion, formularios } }
  })

// Sibling (non-nested) route: the trailing underscore on `$cuce_` detaches it
// from the `$cuce` detail route, so that one does not need to render an Outlet.
export const Route = createFileRoute('/licitaciones/$cuce_/propuesta')({
  component: PropuestaLicitacion,
  loader: async ({ params }) => {
    const datos = await getPropuesta({ data: params.cuce })
    if (!datos.licitacion) throw notFound()
    return { licitacion: datos.licitacion }
  },
  notFoundComponent: LicitacionNoEncontrada,
})

type Datos = NonNullable<Awaited<ReturnType<typeof getPropuesta>>['licitacion']>
type Formulario = Datos['formularios'][number]
type Criterio = Datos['criteriosPuntaje'][number]
type Rango = Criterio['rangos'][number]
type ErrorNoSubsanable = Datos['erroresNoSubsanables'][number]

// ---- Spanish labels for stored enum values --------------------------------

const ETIQUETA_CATEGORIA_FORMULARIO: Record<string, string> = {
  administrativo_legal: 'Administrativo y legal',
  tecnico: 'Técnico',
  economico: 'Económico',
}

const ETIQUETA_ESTADO_FORMULARIO: Record<string, string> = {
  pendiente: 'Pendiente',
  en_curso: 'En curso',
  listo: 'Listo',
  verificado: 'Verificado',
  no_aplica: 'No aplica',
}

const ESTILO_ESTADO_FORMULARIO: Record<string, string> = {
  pendiente: 'border-red-500/50 bg-red-500/10 text-red-800 dark:text-red-300',
  en_curso: 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300',
  listo: 'border-emerald-600/40 bg-emerald-600/10 text-emerald-800 dark:text-emerald-300',
  verificado: 'border-emerald-600/60 bg-emerald-600/20 text-emerald-900 dark:text-emerald-200',
  no_aplica: 'border-[var(--line)] bg-[var(--chip-bg)] text-[var(--sea-ink-soft)]',
}

/** Written question that asks the entity how to score exactly four mejoras. */
const CONSULTA_VACIO_MEJORAS = 7
/**
 * The only criterion whose ranges count whole mejoras, so the only one where a
 * gap between ranges means "no score defined". The other criteria are bands of
 * multiples of the reference price and are not checked for integer holes.
 */
const CRITERIO_MEJORAS = 5

// ---- Small helpers ---------------------------------------------------------
// Points are `numeric(7,2)` strings. They are handled as integer hundredths
// (BigInt), never through floats, so sums and gaps are exact.

/** "85.0000" -> "85", "70.50" -> "70,5": text only, decimal comma, no trailing zeros. */
function decimalSinCeros(numeric: string): string {
  const sinCeros = numeric.includes('.') ? numeric.replace(/0+$/, '').replace(/\.$/, '') : numeric
  return sinCeros.replace('.', ',')
}

/** A `numeric` string with at most two significant decimals -> hundredths. */
function aCentesimas(numeric: string): bigint {
  const limpio = numeric.includes('.') ? numeric.replace(/0+$/, '').replace(/\.$/, '') : numeric
  const m = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(limpio)
  if (!m) throw new RangeError(`Puntaje no válido: "${numeric}"`)
  const [, signo, entero, fraccion = ''] = m
  return BigInt(`${signo}${entero}${fraccion.padEnd(2, '0')}`)
}

/** Hundredths -> "5", "5,5", "5,25". */
function textoCentesimas(centesimas: bigint): string {
  const negativo = centesimas < 0n
  const abs = negativo ? -centesimas : centesimas
  const entero = (abs / 100n).toString()
  const fraccion = (abs % 100n).toString().padStart(2, '0').replace(/0+$/, '')
  return `${negativo ? '-' : ''}${entero}${fraccion ? `,${fraccion}` : ''}`
}

function textoPuntosDecimales(numeric: string): string {
  const centesimas = aCentesimas(numeric)
  return `${textoCentesimas(centesimas)} ${centesimas === 100n ? 'punto' : 'puntos'}`
}

/**
 * Whole counts that fall between the defined ranges of a counting criterion,
 * found with the domain rule (`puntajeDeCriterio`): a count is a hole when the
 * rule answers `sin_rango_definido`. Only counts between the lowest range start
 * and the highest range start are examined.
 */
function huecosEnConteo(rangos: readonly Rango[]): number[] {
  const tabla = rangos.flatMap((r) =>
    r.multiploPrecioReferencialDesde === null
      ? []
      : [
          {
            desde: Number(r.multiploPrecioReferencialDesde),
            hasta:
              r.multiploPrecioReferencialHasta === null
                ? undefined
                : Number(r.multiploPrecioReferencialHasta),
            puntos: Number(r.puntaje),
          },
        ],
  )
  if (tabla.length === 0) return []
  const minimo = Math.min(...tabla.map((r) => r.desde))
  const maximo = Math.max(...tabla.map((r) => r.desde))
  const huecos: number[] = []
  for (let valor = minimo; valor <= maximo; valor++) {
    if (puntajeDeCriterio({ rangos: tabla, valor }).tipo === 'sin_rango_definido') {
      huecos.push(valor)
    }
  }
  return huecos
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

function FilaFormulario({ f }: { f: Formulario }) {
  // A missing form is direct disqualification only when the form is required.
  // A non-required form flagged "no subsanable" is conditional (A-10, A-2b,
  // A-6): it only becomes mandatory when its condition applies, and its note
  // says when. The marking must not contradict that note.
  const muerteSubita = f.ausenciaEsNoSubsanable && f.esObligatorio
  const condicional = f.ausenciaEsNoSubsanable && !f.esObligatorio
  const noAplica = f.estado === 'no_aplica'

  return (
    <li
      className={`rounded-xl border bg-[var(--chip-bg)] p-4 ${
        muerteSubita && !noAplica
          ? 'border-red-600/60 border-l-8 border-l-red-700'
          : condicional && !noAplica
            ? 'border-amber-500/60 border-l-8 border-l-amber-600'
            : 'border-[var(--line)]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="m-0 text-xs font-bold text-[var(--sea-ink-soft)]">
            {ETIQUETA_CATEGORIA_FORMULARIO[f.categoria] ?? f.categoria}
          </p>
          <h3 className="m-0 text-lg font-bold text-[var(--sea-ink)]">
            <span className="mr-2 rounded-md bg-[var(--sea-ink)] px-2 py-0.5 text-sm text-[var(--chip-bg)]">
              {f.codigo}
            </span>
            {f.nombre}
          </h3>
        </div>
        <span
          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${
            ESTILO_ESTADO_FORMULARIO[f.estado] ?? ESTILO_ESTADO_FORMULARIO.no_aplica
          }`}
        >
          {ETIQUETA_ESTADO_FORMULARIO[f.estado] ?? f.estado}
        </span>
      </div>

      <p className="mt-3 mb-0 flex flex-wrap gap-2">
        <span
          className={`rounded-md border-2 px-2 py-0.5 text-xs font-bold ${
            f.esObligatorio
              ? 'border-amber-600 bg-amber-500/10 text-amber-800 dark:text-amber-300'
              : 'border-[var(--line)] text-[var(--sea-ink-soft)]'
          }`}
        >
          {f.esObligatorio ? 'Obligatorio' : 'Condicional: sólo si corresponde'}
        </span>
      </p>

      {muerteSubita && (
        <div role="alert" className="mt-3 rounded-lg bg-red-700 p-3 text-white">
          <p className="m-0 text-sm font-extrabold tracking-wide uppercase">
            ⚠ Si falta, la propuesta se descalifica
          </p>
          <p className="mt-1 mb-0 text-sm">
            Error no subsanable: no hay oportunidad de corregirlo ni de presentarlo después de la
            apertura.
          </p>
        </div>
      )}

      {condicional && (
        <div
          role="note"
          className="mt-3 rounded-lg border-l-4 border-amber-600 bg-amber-500/10 p-3"
        >
          <p className="m-0 text-xs font-bold tracking-wide text-amber-800 uppercase dark:text-amber-300">
            ⚠ Descalifica si es exigible y falta
          </p>
          <p className="mt-1 mb-0 text-sm text-[var(--sea-ink)]">
            No es obligatorio en todos los casos. Cuando su condición se cumple y el formulario no
            está, es error no subsanable.
            {f.notas === null && ' Revise el DBC para confirmar cuándo es exigible.'}
          </p>
        </div>
      )}

      {f.notas !== null && (
        <p
          className={`mt-3 mb-0 text-sm ${
            condicional
              ? 'rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 font-semibold text-[var(--sea-ink)]'
              : 'text-[var(--sea-ink)]'
          }`}
        >
          <span className="island-kicker mr-1">Nota</span> {f.notas}
        </p>
      )}

      <dl className="mt-3 mb-0 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <Dato etiqueta="Responsable">
          {f.responsable ?? <span className="text-[var(--sea-ink-soft)]">Sin asignar</span>}
        </Dato>
      </dl>
    </li>
  )
}

function SeccionChecklist({ formularios }: { formularios: Formulario[] }) {
  const aplican = formularios.filter((f) => f.estado !== 'no_aplica')
  const noAplican = formularios.length - aplican.length
  const listos = aplican.filter((f) => f.estado === 'listo' || f.estado === 'verificado')
  const cuenta = (estado: string) => aplican.filter((f) => f.estado === estado).length
  const porcentaje = aplican.length === 0 ? 0 : Math.round((listos.length * 100) / aplican.length)
  const faltan = aplican.length - listos.length
  const criticosSinListo = aplican.filter(
    (f) =>
      f.ausenciaEsNoSubsanable &&
      f.esObligatorio &&
      f.estado !== 'listo' &&
      f.estado !== 'verificado',
  ).length

  return (
    <section className="island-shell rounded-2xl p-5 sm:p-7" aria-labelledby="checklist">
      <p className="island-kicker mb-1">Sección A</p>
      <h2 id="checklist" className="display-title mb-1 text-2xl font-bold text-[var(--sea-ink)]">
        Checklist de formularios
      </h2>
      <p className="mt-0 mb-5 text-sm text-[var(--sea-ink-soft)]">
        Formularios que componen la propuesta, en orden de código.
      </p>

      <div
        role="note"
        className="mb-5 rounded-xl border-2 border-red-700 bg-red-500/10 p-4 text-[var(--sea-ink)]"
      >
        <p className="m-0 text-base font-extrabold text-red-800 dark:text-red-300">
          ⚠ Falta un solo formulario y se pierde todo
        </p>
        <p className="mt-1 mb-0 text-sm">
          La ausencia de un formulario es un <strong>error no subsanable</strong>: descalificación
          directa, sin posibilidad de corregir después de la apertura de propuestas.
        </p>
      </div>

      {formularios.length === 0 ? (
        <p className="m-0 text-[var(--sea-ink-soft)]">
          Esta licitación todavía no tiene formularios cargados.
        </p>
      ) : (
        <>
          <div className="mb-5 rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] p-4">
            <p className="island-kicker m-0">Avance</p>
            <p className="mt-1 mb-2 text-2xl font-bold text-[var(--sea-ink)]">
              {listos.length} de {aplican.length} formularios listos o verificados
            </p>
            <div
              className="h-3 w-full overflow-hidden rounded-full bg-[var(--line)]"
              role="progressbar"
              aria-label="Formularios listos o verificados"
              aria-valuemin={0}
              aria-valuemax={aplican.length}
              aria-valuenow={listos.length}
            >
              <div className="h-full bg-emerald-600" style={{ width: `${porcentaje}%` }} />
            </div>
            <p className="mt-2 mb-0 text-sm text-[var(--sea-ink)]">
              {faltan === 0
                ? 'No falta ningún formulario.'
                : `Faltan ${faltan} ${faltan === 1 ? 'formulario' : 'formularios'}: ${cuenta('pendiente')} pendientes y ${cuenta('en_curso')} en curso.`}{' '}
              Verificados: {cuenta('verificado')}. Listos sin verificar: {cuenta('listo')}.
              {noAplican > 0 &&
                ` ${noAplican} ${noAplican === 1 ? 'no aplica' : 'no aplican'} y no se cuentan.`}
            </p>
            {criticosSinListo > 0 && (
              <p className="mt-2 mb-0 text-sm font-bold text-red-800 dark:text-red-300">
                ⚠ {criticosSinListo}{' '}
                {criticosSinListo === 1
                  ? 'formulario obligatorio, de descalificación directa, aún no está listo'
                  : 'formularios obligatorios, de descalificación directa, aún no están listos'}
                .
              </p>
            )}
          </div>

          <ol className="m-0 grid list-none gap-4 p-0">
            {formularios.map((f) => (
              <FilaFormulario key={f.codigo} f={f} />
            ))}
          </ol>
        </>
      )}
    </section>
  )
}

/** Human wording of the tolerance of a non-waivable error; null when it has none. */
function textoTolerancia(e: ErrorNoSubsanable): string | null {
  if (e.toleranciaValor === null) return null
  const valor = decimalSinCeros(e.toleranciaValor)
  if (e.toleranciaTipo === 'monto' && e.toleranciaUnidad === 'porcentaje') {
    return `El monto de la garantía tolera hasta ${valor} % por debajo de lo solicitado. Más allá de eso, descalifica.`
  }
  if (e.toleranciaTipo === 'plazo' && e.toleranciaUnidad === 'dias_calendario') {
    const dias = Number(e.toleranciaValor)
    return `La vigencia de la garantía tolera hasta ${valor} ${dias === 1 ? 'día calendario' : 'días calendario'} menos de lo solicitado. Más allá de eso, descalifica.`
  }
  // Unknown tolerance kind: show the stored values rather than hide them.
  return `Tolerancia: ${valor} (${e.toleranciaUnidad ?? e.toleranciaTipo}). Más allá de eso, descalifica.`
}

function SeccionErrores({ errores }: { errores: ErrorNoSubsanable[] }) {
  return (
    <section className="island-shell rounded-2xl p-5 sm:p-7" aria-labelledby="errores">
      <p className="island-kicker mb-1">Sección B</p>
      <h2 id="errores" className="display-title mb-1 text-2xl font-bold text-[var(--sea-ink)]">
        Errores no subsanables
      </h2>
      <p className="mt-0 mb-5 text-sm text-[var(--sea-ink-soft)]">
        Cada uno de estos errores descalifica directamente la propuesta. No hay plazo para
        corregirlos.
      </p>

      {errores.length === 0 ? (
        <p className="m-0 text-[var(--sea-ink-soft)]">
          Esta licitación todavía no tiene errores no subsanables cargados.
        </p>
      ) : (
        <ol className="m-0 grid list-none gap-3 p-0">
          {errores.map((e) => {
            const tolerancia = textoTolerancia(e)
            return (
              <li
                key={e.numero}
                className="flex gap-3 rounded-xl border border-red-600/40 border-l-8 border-l-red-700 bg-[var(--chip-bg)] p-4"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-red-700 text-sm font-bold text-white">
                  {e.numero}
                </span>
                <div className="min-w-0">
                  <p className="m-0 text-base font-semibold text-[var(--sea-ink)]">
                    {e.descripcion}
                  </p>
                  {tolerancia !== null ? (
                    <p className="mt-2 mb-0 rounded-lg border-l-4 border-amber-600 bg-amber-500/10 p-3 text-sm font-semibold text-[var(--sea-ink)]">
                      <span className="island-kicker mr-1">Tolerancia</span> {tolerancia}
                    </p>
                  ) : (
                    <p className="mt-1 mb-0 text-sm text-[var(--sea-ink-soft)]">
                      Sin tolerancia: cualquier desvío descalifica.
                    </p>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

function TarjetaCriterio({ c }: { c: Criterio }) {
  const huecos = c.numero === CRITERIO_MEJORAS ? huecosEnConteo(c.rangos) : []

  // Rows follow `orden`; each hole is shown as its own row, right next to the
  // range above it, so the gap is visible where the points are read.
  const bajaConElOrden =
    c.rangos.length > 1 &&
    Number(c.rangos[0].multiploPrecioReferencialDesde ?? 0) >
      Number(c.rangos[c.rangos.length - 1].multiploPrecioReferencialDesde ?? 0)
  const filas: Array<{ tipo: 'rango'; rango: Rango } | { tipo: 'hueco'; valor: number }> =
    c.rangos.map((rango) => ({ tipo: 'rango' as const, rango }))
  for (const valor of huecos) {
    const vecino = c.rangos
      .map((r, i) => ({ i, desde: Number(r.multiploPrecioReferencialDesde ?? NaN) }))
      .filter((x) => x.desde > valor)
      .sort((a, b) => a.desde - b.desde)[0]
    const posicion = vecino === undefined ? filas.length : bajaConElOrden ? vecino.i + 1 : vecino.i
    filas.splice(posicion, 0, { tipo: 'hueco', valor })
  }

  const evaluado = c.puntajeAutoevaluado !== null
  const brecha = evaluado ? aCentesimas(c.puntajeMaximo) - aCentesimas(c.puntajeAutoevaluado!) : 0n

  return (
    <li className="rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="m-0 text-xs font-bold text-[var(--sea-ink-soft)]">
            Criterio {c.numero} · Formulario {c.formularioCodigo}
          </p>
          <h3 className="m-0 text-lg font-bold text-[var(--sea-ink)]">{c.nombre}</h3>
        </div>
        <span className="rounded-full border border-[var(--lagoon-deep)] px-3 py-0.5 text-sm font-bold text-[var(--lagoon-deep)]">
          Máximo: {textoPuntosDecimales(c.puntajeMaximo)}
        </span>
      </div>

      {huecos.length > 0 && (
        <div
          role="alert"
          className="mt-3 rounded-lg border-2 border-red-700 bg-red-500/10 p-3 text-[var(--sea-ink)]"
        >
          <p className="m-0 text-sm font-extrabold tracking-wide text-red-800 uppercase dark:text-red-300">
            ⚠ Vacío en la tabla de puntaje
          </p>
          <p className="mt-1 mb-0 text-sm">
            {huecos.length === 1
              ? `Ofrecer exactamente ${huecos[0]} mejoras no cae en ningún rango`
              : `Ofrecer exactamente ${huecos.join(' o ')} mejoras no cae en ningún rango`}
            : el DBC no define cuántos puntos se obtienen. <strong>No se asume ningún puntaje.</strong>{' '}
            Está planteado en la <strong>consulta escrita N° {CONSULTA_VACIO_MEJORAS}</strong>. Hasta
            tener respuesta, no cuente con ese caso en la autoevaluación.
          </p>
        </div>
      )}

      <div className="mt-3 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--line)] text-[var(--sea-ink-soft)]">
              <th className="py-2 pr-3 font-bold">Rango</th>
              <th className="py-2 pr-3 text-right font-bold">Monto equivalente</th>
              <th className="py-2 text-right font-bold">Puntos</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((fila) =>
              fila.tipo === 'rango' ? (
                <tr key={fila.rango.id} className="border-b border-[var(--line)] align-top">
                  <td className="py-2 pr-3 text-[var(--sea-ink)]">{fila.rango.descripcion}</td>
                  <td className="py-2 pr-3 text-right whitespace-nowrap text-[var(--sea-ink)]">
                    {fila.rango.montoEquivalente !== null
                      ? formatearBs(fila.rango.montoEquivalente)
                      : '—'}
                  </td>
                  <td className="py-2 text-right font-bold whitespace-nowrap text-[var(--sea-ink)]">
                    {textoPuntosDecimales(fila.rango.puntaje)}
                  </td>
                </tr>
              ) : (
                <tr
                  key={`hueco-${fila.valor}`}
                  className="border-b-2 border-red-700 bg-red-700/15 align-top"
                >
                  <td className="py-2 pr-3 font-bold text-red-800 dark:text-red-300">
                    ⚠ {fila.valor} mejoras
                  </td>
                  <td className="py-2 pr-3 text-right text-[var(--sea-ink-soft)]">—</td>
                  <td className="py-2 text-right font-bold whitespace-nowrap text-red-800 dark:text-red-300">
                    Sin rango definido
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>

      {c.notas !== null && (
        <p className="mt-3 mb-0 text-sm text-[var(--sea-ink)]">
          <span className="island-kicker mr-1">Notas</span> {c.notas}
        </p>
      )}

      <div className="mt-3 rounded-lg border border-[var(--line)] p-3 text-sm">
        <span className="island-kicker mr-1">Autoevaluación</span>
        {evaluado ? (
          <span className="font-semibold text-[var(--sea-ink)]">
            {textoPuntosDecimales(c.puntajeAutoevaluado!)} de {textoPuntosDecimales(c.puntajeMaximo)}
            {brecha > 0n
              ? ` · faltan ${textoCentesimas(brecha)} para el máximo`
              : brecha === 0n
                ? ' · máximo alcanzado'
                : ' · supera el máximo del criterio'}
          </span>
        ) : (
          <span className="font-semibold text-[var(--sea-ink-soft)]">
            Sin evaluar (todavía no es un cero: no hay puntaje autoevaluado)
          </span>
        )}
      </div>
    </li>
  )
}

function SeccionPuntaje({
  criterios,
  puntajeTecnicoMinimo,
}: {
  criterios: Criterio[]
  puntajeTecnicoMinimo: string | null
}) {
  const totalMaximo = criterios.reduce((suma, c) => suma + aCentesimas(c.puntajeMaximo), 0n)
  const alcanza30 = totalMaximo === BigInt(PUNTAJE_MAXIMO_C2) * 100n
  const evaluados = criterios.filter((c) => c.puntajeAutoevaluado !== null)
  const totalAutoevaluado = evaluados.reduce((s, c) => s + aCentesimas(c.puntajeAutoevaluado!), 0n)
  const criterioConHueco = criterios.find(
    (c) => c.numero === CRITERIO_MEJORAS && huecosEnConteo(c.rangos).length > 0,
  )
  const valoresConHueco = criterioConHueco ? huecosEnConteo(criterioConHueco.rangos) : []

  return (
    <section className="island-shell rounded-2xl p-5 sm:p-7" aria-labelledby="puntaje">
      <p className="island-kicker mb-1">Sección C</p>
      <h2 id="puntaje" className="display-title mb-1 text-2xl font-bold text-[var(--sea-ink)]">
        Los {PUNTAJE_MAXIMO_C2} puntos del Formulario C-2
      </h2>
      <p className="mt-0 mb-5 text-sm text-[var(--sea-ink-soft)]">
        Matriz de puntaje con la autoevaluación de la propuesta, criterio por criterio.
      </p>

      <div
        role="note"
        className="mb-5 rounded-xl border-2 border-red-700 bg-red-500/10 p-4 text-[var(--sea-ink)]"
      >
        {puntajeTecnicoMinimo !== null ? (
          <>
            <p className="m-0 text-base font-extrabold text-red-800 dark:text-red-300">
              ⚠ Menos de {decimalSinCeros(puntajeTecnicoMinimo)} puntos en la evaluación técnica
              descalifica la propuesta
            </p>
            <p className="mt-1 mb-0 text-sm">
              El Formulario C-2 aporta hasta {PUNTAJE_MAXIMO_C2} puntos a esa evaluación técnica.
            </p>
          </>
        ) : (
          <p className="m-0 text-sm">
            Este proceso no define un puntaje técnico mínimo de descalificación.
          </p>
        )}
      </div>

      {criterioConHueco !== undefined && (
        <div role="alert" className="mb-5 rounded-xl bg-red-700 p-4 text-white">
          <p className="m-0 text-base font-extrabold">
            ⚠ El criterio {criterioConHueco.numero} tiene un vacío: {valoresConHueco.join(' o ')}{' '}
            mejoras no puntúan
          </p>
          <p className="mt-1 mb-0 text-sm">
            Pendiente de respuesta a la consulta escrita N° {CONSULTA_VACIO_MEJORAS}. Detalle más
            abajo, en el criterio {criterioConHueco.numero}.
          </p>
        </div>
      )}

      {criterios.length === 0 ? (
        <p className="m-0 text-[var(--sea-ink-soft)]">
          Esta licitación todavía no tiene criterios de puntaje cargados.
        </p>
      ) : (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] p-4">
              <p className="island-kicker m-0">Suma de los máximos</p>
              <p className="mt-1 mb-1 text-2xl font-bold text-[var(--sea-ink)]">
                {textoCentesimas(totalMaximo)} de {PUNTAJE_MAXIMO_C2} puntos
              </p>
              <p
                className={`m-0 text-sm font-semibold ${
                  alcanza30 ? 'text-emerald-800 dark:text-emerald-300' : 'text-red-800 dark:text-red-300'
                }`}
              >
                {alcanza30
                  ? `✓ Los ${criterios.length} criterios suman exactamente ${PUNTAJE_MAXIMO_C2} puntos.`
                  : `⚠ Los ${criterios.length} criterios cargados suman ${textoCentesimas(totalMaximo)}, no ${PUNTAJE_MAXIMO_C2}. Hay que revisar los datos cargados.`}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] p-4">
              <p className="island-kicker m-0">Autoevaluación</p>
              {evaluados.length === 0 ? (
                <>
                  <p className="mt-1 mb-1 text-2xl font-bold text-[var(--sea-ink-soft)]">
                    Sin evaluar
                  </p>
                  <p className="m-0 text-sm text-[var(--sea-ink)]">
                    Ningún criterio tiene puntaje autoevaluado. Eso no significa cero puntos: aún
                    no se ha evaluado.
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-1 mb-1 text-2xl font-bold text-[var(--sea-ink)]">
                    {textoCentesimas(totalAutoevaluado)} de {textoCentesimas(totalMaximo)} puntos
                  </p>
                  <p className="m-0 text-sm text-[var(--sea-ink)]">
                    {evaluados.length} de {criterios.length} criterios evaluados; faltan{' '}
                    {textoCentesimas(totalMaximo - totalAutoevaluado)} puntos para el máximo.
                  </p>
                </>
              )}
            </div>
          </div>

          <ol className="m-0 grid list-none gap-4 p-0">
            {criterios.map((c) => (
              <TarjetaCriterio key={c.numero} c={c} />
            ))}
          </ol>
        </>
      )}
    </section>
  )
}

function PropuestaLicitacion() {
  const { licitacion: l } = Route.useLoaderData()

  return (
    <div className="grid gap-6">
      <section className="island-shell rounded-2xl p-5 sm:p-7" aria-labelledby="propuesta">
        <p className="island-kicker mb-1">{l.numero}</p>
        <h2 id="propuesta" className="display-title mb-1 text-2xl font-bold text-[var(--sea-ink)]">
          Preparación de la propuesta
        </h2>
        <p className="mt-0 mb-3 text-base text-[var(--sea-ink-soft)]">{l.objeto}</p>
        <p className="m-0 text-sm">
          <Link
            to="/licitaciones/$cuce"
            params={{ cuce: l.cuce }}
            className="font-semibold text-[var(--lagoon-deep)]"
          >
            ← Ver ficha y cronograma de la licitación
          </Link>
        </p>
      </section>

      <SeccionChecklist formularios={l.formularios} />
      <SeccionErrores errores={l.erroresNoSubsanables} />
      <SeccionPuntaje
        criterios={l.criteriosPuntaje}
        puntajeTecnicoMinimo={l.puntajeTecnicoMinimo}
      />
    </div>
  )
}
