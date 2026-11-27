# Scaffold del portal de licitaciones en Render

Monorepo nuevo en el repo vacio portal-licitaciones: TanStack Start en front/, API Hono en back/,
y un Blueprint render.yaml en la raiz que declara los dos web services mas un Postgres.
Estado: en curso. Cuenta Render: robertoarellanoch@gmail.com / Roberto's workspace (tea-dc4vhtei0phs73bqpaeg).

## Specs

- **S1** (request literal): "crea un projecto en render que este conectado a este repo(que esta vacio) para que despliegue desde una carpeta(que por ahora se llame front) para depslegar front y otra back. Asi ya dejmos la estructura lista."
- **S2** (request literal): "y este projectos enlazalo a dicho repo https://github.com/RobertoArellanoChoque/portal-licitaciones.git"
- **S3** (request literal): "https://tanstack.com/start/latest quiero que usemos esto con el framework https://tanstack.com/ para empezar la basico y dime que base de datos SQL conviene"
- **S4** (decision del usuario): Postgres gestionado por Render en plan free. El usuario eligio esta opcion sabiendo que "caduca en 30 dias" y que hay que migrarlo o pagarlo antes.
- **S5** (request literal): "si hacelo pero en ego-lite y con la cuenta de robertoarellanoch@gmail.com" — el trabajo en navegador va en ego-lite, no en el navegador por defecto.

### Evidencia tecnica verificada (no inventada)

- TanStack Start 1.0 estable el 2026-10-13; `@tanstack/react-start` 1.169.x; requiere Vite 8.
- Render es Official Partner de TanStack Start. La doc oficial de hosting dice que Start corre en Render
  como "Node web service built with Nitro", con render.yaml, y que "Render supplies PORT, and Nitro reads it at runtime".
- Build/start de Nitro: `npm run build` y `node .output/server/index.mjs`.
- `npx @tanstack/cli create` soporta `--deployment render` de forma oficial. `create-start-app` esta deprecado.
- Render solo ofrece Postgres como SQL gestionada (Key Value es Redis). El Postgres free expira a los 30 dias
  (bajo de 90 a 30 el 2024-05-20).
- El CLI de Render NO crea Projects ni aplica Blueprints: `render projects` solo lista y `render blueprints`
  solo tiene `validate`. Aplicar el Blueprint es New > Blueprint en el dashboard.

## Tasks

| ID | Specs | Que hace | Ruta | Commit |
| --- | --- | --- | --- | --- |
| T1 | S3, S1 | Scaffold de front/ con TanStack Start: `--deployment render`, add-ons drizzle (postgresql), tanstack-query, shadcn | front/ | |
| T2 | S1 | API minima en back/ con Hono sobre Node, health check en /health | back/ | |
| T3 | S1, S2, S4 | render.yaml en la raiz: web service front, web service back, Postgres portal-db free, con rootDir y buildFilter por carpeta | render.yaml | |
| T4 | S1 | `render blueprints validate ./render.yaml` en verde | — | |
| T5 | S2 | Commit inicial y push a main (el repo no tiene ni una ref) | — | |
| T6 | S1, S2, S5 | Aplicar el Blueprint en el dashboard de Render desde ego-lite y verificar que los dos servicios deployan | — | |

## Log

- **L1** (request original, verbatim): "quiero que instales brew update / brew install render es el CLI de render que quieor que usemos para depslegar la aplicacion cuando este lista y lo pruebes" -> luego "si hacelo pero en ego-lite y con la cuenta de robertoarellanoch@gmail.com" -> luego "crea un projecto en render que este conectado a este repo(que esta vacio) para que despliegue desde una carpeta(que por ahora se llame front) para depslegar front y otra back. Asi ya dejmos la estructura lista. y este projectos enlazalo a dicho repo https://github.com/RobertoArellanoChoque/portal-licitaciones.git" -> luego "https://tanstack.com/start/latest quiero que usemos esto con el framework https://tanstack.com/ para empezar la basico y dime que base de datos SQL conviene".
- **L2**: render CLI v2.39.0 instalado por brew. `render whoami` devuelve robertoarellanoch@gmail.com (usr-dc4vhtei0phs73bqpav0). Workspace activo seteado a tea-dc4vhtei0phs73bqpaeg.
- **L3**: La autorizacion del device login NO paso por ego-lite: `render login` abrio tambien el navegador por defecto y el token se autorizo ahi. Avisado al usuario; el token resultante es de la cuenta correcta.
- **L4**: Advertencia entregada al usuario: TanStack Start ya es full-stack (SSR + server functions), asi que un back/ separado no es necesario para hablar con la DB. Se mantiene front/ + back/ porque S1 lo pide explicitamente; el back/ queda como API para futuros consumidores (app movil, integraciones RUPE/SICOES).
- **L5**: El repo remoto esta vacio de verdad: `git ls-remote` no devuelve ninguna ref. Por eso hay que pushear antes de poder crear servicios en Render.
