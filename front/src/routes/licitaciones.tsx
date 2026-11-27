import { Link, Outlet, createFileRoute } from '@tanstack/react-router'

// Layout for every /licitaciones/* screen: shared heading and a way back to the list.
export const Route = createFileRoute('/licitaciones')({
  component: LicitacionesLayout,
})

function LicitacionesLayout() {
  return (
    <main className="page-wrap px-4 pb-10 pt-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="island-kicker mb-1">Pre-adjudicación</p>
          <h1 className="display-title m-0 text-3xl font-bold text-[var(--sea-ink)] sm:text-4xl">
            Licitaciones
          </h1>
        </div>
        <Link
          to="/licitaciones"
          className="nav-link text-sm font-semibold"
          activeOptions={{ exact: true }}
          activeProps={{ className: 'nav-link is-active text-sm font-semibold' }}
        >
          ← Volver al listado
        </Link>
      </header>
      <Outlet />
    </main>
  )
}
