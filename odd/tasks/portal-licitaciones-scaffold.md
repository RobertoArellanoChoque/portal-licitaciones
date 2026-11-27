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
| T1 (da20dd1) | S3, S1 | Scaffold de front/ con TanStack Start: `--deployment render`, add-ons drizzle (postgresql), tanstack-query, shadcn | front/ | |
| T2 (ba9f5cd) | S1 | API minima en back/ con Hono sobre Node, health check en /health | back/ | |
| T3 (26ef65c) | S1, S2, S4 | render.yaml en la raiz: web service front, web service back, Postgres portal-db free, con rootDir y buildFilter por carpeta | render.yaml | |
| T4 (hecho) | S1 | `render blueprints validate ./render.yaml` en verde | — | |
| T5 (hecho) | S2 | Commit inicial y push a main (el repo no tiene ni una ref) | — | |
| T6 (hecho) | S1, S2, S5 | Aplicar el Blueprint en el dashboard de Render desde ego-lite y verificar que los dos servicios deployan | — | verificado en produccion |

## Log

- **L1** (request original, verbatim): "quiero que instales brew update / brew install render es el CLI de render que quieor que usemos para depslegar la aplicacion cuando este lista y lo pruebes" -> luego "si hacelo pero en ego-lite y con la cuenta de robertoarellanoch@gmail.com" -> luego "crea un projecto en render que este conectado a este repo(que esta vacio) para que despliegue desde una carpeta(que por ahora se llame front) para depslegar front y otra back. Asi ya dejmos la estructura lista. y este projectos enlazalo a dicho repo https://github.com/RobertoArellanoChoque/portal-licitaciones.git" -> luego "https://tanstack.com/start/latest quiero que usemos esto con el framework https://tanstack.com/ para empezar la basico y dime que base de datos SQL conviene".
- **L2**: render CLI v2.39.0 instalado por brew. `render whoami` devuelve robertoarellanoch@gmail.com (usr-dc4vhtei0phs73bqpav0). Workspace activo seteado a tea-dc4vhtei0phs73bqpaeg.
- **L3**: La autorizacion del device login NO paso por ego-lite: `render login` abrio tambien el navegador por defecto y el token se autorizo ahi. Avisado al usuario; el token resultante es de la cuenta correcta.
- **L4**: Advertencia entregada al usuario: TanStack Start ya es full-stack (SSR + server functions), asi que un back/ separado no es necesario para hablar con la DB. Se mantiene front/ + back/ porque S1 lo pide explicitamente; el back/ queda como API para futuros consumidores (app movil, integraciones RUPE/SICOES).
- **L5**: El repo remoto esta vacio de verdad: `git ls-remote` no devuelve ninguna ref. Por eso hay que pushear antes de poder crear servicios en Render.
- **L6**: El add-on render de la CLI de TanStack genero front/render.yaml con los env vars oficiales
  NITRO_PRESET=render-com y HOST=0.0.0.0, build "npm install && npm run build", start "npm run start"
  (que es "node .output/server/index.mjs"). Ese archivo se elimino y sus valores se movieron al render.yaml
  de la raiz, para no dejar dos blueprints en conflicto.
- **L7**: Doc de monorepo de Render verificada: el ejemplo oficial usa rootDir: frontend junto con
  buildFilter.paths: [frontend/**], o sea los paths del buildFilter son relativos a la raiz del repo
  aunque el servicio tenga rootDir. El render.yaml quedo asi.
- **L8**: "render blueprints validate ./render.yaml" devuelve valid: true con 3 acciones (portal-db, back, front).
- **L9**: El build de back/ fallo primero con TS2591 y TS2584 (process y console no encontrados) porque
  TypeScript resolvio a 7.0.2 y no tomo @types/node automaticamente. Se arreglo agregando "types": ["node"]
  al tsconfig. Ahora el build sale con exit 0. El primer job habia dado exit 0 falso porque
  "npm run build | tail" enmascaraba el codigo de salida de tsc.
- **L10**: T5 BLOQUEADO. "git push -u origin main" devuelve 403: "Permission to
  RobertoArellanoChoque/portal-licitaciones.git denied to agedrex". El credential helper osxkeychain y gh
  estan autenticados como la cuenta **agedrex**, mientras el repo pertenece a **RobertoArellanoChoque**
  (la misma identidad de la cuenta de Render). Hay 4 commits locales listos: e313c3e, da20dd1, ba9f5cd, 26ef65c.
  Falta una decision del usuario sobre que credencial usar.
- **L11**: Resuelto. El usuario eligio autenticar gh con su cuenta. El boton "Authorize github" de GitHub
  quedaba disabled bajo automatizacion incluso con la pestana visible y con foco, asi que no se forzo por
  JavaScript (seria evadir un control de seguridad de GitHub): el usuario autorizo a mano en ego-lite.
  gh quedo con las dos cuentas y RobertoArellanoChoque como activa.
- **L12**: El push salio con "git -c credential.helper= -c credential.helper='!gh auth git-credential' push",
  que usa el helper de gh solo en ese comando y no toca la config global de git (el osxkeychain seguia
  resolviendo a agedrex). main quedo publicado con los 4 commits.
- **L13**: La GitHub App de Render tambien dejaba su boton "Authorize" disabled bajo automatizacion.
  El usuario autorizo a mano y conecto la app solo al repo portal-licitaciones.
- **L14**: Blueprint creado en Render: exs-dc501tmc6qcc73f77ecg, sync exe-dc502alg1s2s7382pkk0 sobre el
  commit 0c6c4d2, branch main, path render.yaml, con las 3 acciones esperadas.
- **L15**: portal-db creada: dpg-dc502gsipgvc73edolc0-a, Postgres 18, plan free, region oregon,
  databaseName portal_7iwl, user portal. **expiresAt 2026-12-27T22:16:36Z**: esa es la fecha real en que
  la base se borra si no se migra o se pasa a plan pago.
- **L16**: Pendiente de seguridad: Render creo la base con ipAllowList 0.0.0.0/0 ("everywhere"), o sea
  accesible desde cualquier IP. Hay que restringirlo antes de cargar datos reales.
- **L17**: Pendiente de configuracion: FRONTEND_ORIGIN del servicio back quedo vacio a proposito porque la
  URL publica de front no se conoce hasta que Render la asigna. Mientras este vacio, el codigo de back cae
  al fallback '*' y acepta CORS de cualquier origen. Hay que completarlo con la URL real de front.
- **L18**: Recursos creados y verificados en produccion:
  - back: srv-dc502qcipgvc73edpscg, rootDir back, https://back-d4h4.onrender.com
    GET /health -> 200 {"status":"ok",...}; GET /api/tenders -> 200 {"items":[],"total":0}
  - front: srv-dc5034kipgvc73edr0n0, rootDir front, https://front-rqnl.onrender.com
    GET / -> 200 y devuelve HTML renderizado en el servidor (title "TanStack Start Starter")
  - portal-db: dpg-dc502gsipgvc73edolc0-a, status available
- **L19**: L17 resuelto de forma declarativa en vez de a mano. No se uso "render services update --env-var"
  porque su ayuda no aclara si reemplaza el array de env vars completo, lo que habria borrado DATABASE_URL
  y NODE_VERSION del back. En su lugar el render.yaml pasa FRONT_HOST con fromService property host y el
  back arma el origen CORS como https://$FRONT_HOST, con FRONTEND_ORIGIN como override para dominio propio.
  Commit ef735fc. /health ahora expone allowedOrigin para poder verificarlo desde afuera.
- **L20**: Bug introducido en ef735fc y detectado al verificar en produccion: /health devolvia
  allowedOrigin "https://front-rqnl", sin el dominio. "fromService property: host" entrega el host de la
  red privada de Render (front-rqnl), que sirve para llamadas server-to-server pero no es un Origin de
  navegador, asi que nunca habria matcheado un pedido CORS. Render no expone la URL publica por fromService.
  Corregido en f40d640: FRONTEND_ORIGIN va explicito en el render.yaml como https://front-rqnl.onrender.com,
  y FRONT_HOST queda documentado solo para la red privada. Leccion: verificar el valor efectivo en
  produccion, no asumir que una propiedad del blueprint devuelve lo que su nombre sugiere.
