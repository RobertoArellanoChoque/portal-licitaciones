# Portal de licitaciones — MVP pre-adjudicación

Plataforma para cargar licitaciones públicas bolivianas (NB-SABS / SICOES) y hacerles seguimiento.
Primera mitad: la etapa pre-adjudicación, modelada sobre la LPN N° 011/2026 "Ampliación Empedrado de
Vías Distrito 10 Cercado - Tarija" (GAM Tarija), CUCE `26-1601-00-1715123-1-1`.
Estado: en curso. Branch: `feat/licitaciones-pre-adjudicacion`.

## Specs

- **S1** (request literal): "Ya tiene la base de todo el stack, lo que quremos es crear un plataforma de
  seguimiento de projectos que parten de una licitacion. Esta plataforma nace como un MVP siguiendo la
  linia de la licitacion de empedrdo. Los dociemntos y informacion son la base de todas las licitaciones y
  quieir ir creanod una aplicacion para hacerle seguimiento. a lo projectos. Date cuewnta cual es la base y
  como funciona una licitacion y la idea es crear una plataforma para subir licitaciones y manejar"
- **S2** (request literal): "/Users/robertoarellano/Desktop/lic-empedrado" — la carpeta con los documentos
  originales y el know-how destilado de la licitación de empedrado, entregada como fuente del dominio.
- **S3** (decisión del usuario, 27/11/2026): arrancar por **pre-adjudicación**, no por seguimiento de obra.
  Opción elegida: "Cargar la licitación de empedrado con sus documentos, cronograma con alertas, checklist
  de formularios con errores no subsanables, matriz de 30 puntos del C-2, registro de las 8 consultas y los
  riesgos. Datos reales desde el día 1; te sirve para el 01/12 y el 17/12. El seguimiento de obra queda
  modelado pero sin UI."
- **S4** (derivado de S1, "los documentos e información son la base"): cada dato del dominio debe poder
  citar el documento del que proviene. La numeración de un ítem de obra es **relativa al documento que lo
  nombra**, no global, porque las fuentes se contradicen (ver L2). Aplanar los ítems en una tabla única
  destruiría la capacidad de detectar inconsistencias, que es valor verificado del know-how existente.
- **S5** (derivado de S1, "seguimiento"): los plazos son el núcleo. Un plazo del dominio conoce su
  consecuencia jurídica, no es sólo una fecha. Casos verificados que el modelo debe soportar:
  consultas escritas hasta el 02/12/2026 18:00; garantía de seriedad con tolerancia de **0,1%** en monto y
  **2 días calendario** en vigencia (excederlas es error no subsanable); anticipo solicitable sólo dentro
  de **15 días calendario** desde la suscripción o se pierde; planilla pagada a **45 días calendario**, con
  derecho a ampliación de plazo desde el día 46 e interés desde el día 60.
- **S6** (derivado de S3): el seguimiento post-adjudicación (contrato, planillas, multas, recepciones)
  se modela en el schema pero **no** recibe UI en este MVP.
- **S7** (descubierto al verificar T3, 27/11/2026): toda fecha y hora de un plazo se muestra **siempre en
  hora de Bolivia** (`America/La_Paz`, UTC-4), con el huso indicado de forma explícita, y **nunca** en el
  huso del cliente. El dato almacenado es correcto (la inspección previa es 2026-12-01 12:00 UTC = 08:00
  en Tarija), pero la máquina del usuario está en `America/Argentina/Buenos_Aires` (UTC-3): un
  `toLocaleString()` por defecto mostraría **09:00** para una reunión obligatoria de las **08:00**, y el
  usuario llegaría una hora tarde a la inspección cuya omisión equivale a aceptar todas las condiciones
  del contrato. Un cronograma que miente la hora no tiene valor. Requiere test.

### Evidencia del dominio (verificada en los documentos de S2, no inventada)

Identidad del proceso: Licitación Pública Nacional LPN N° 011/2026, primera convocatoria, GAM Tarija
(código `1601-00`), tipo Obras, modalidad Licitación Pública NB-SABS (D.S. 0181), convocatoria Nacional.
Precio referencial **Bs 2.282.796,61**, adjudicación **por el total**, método **Calidad, Propuesta
Técnica y Costo**. Umbral del 85% = Bs 1.940.377,12 (por debajo se exige garantía adicional).
Publicado 26/11/2026. Propuesta electrónica por RUPE con subasta electrónica.

Ciclo de una licitación pública (DS 0181): actividades previas → convocatoria en SICOES con su CUCE →
consultas y aclaraciones → presentación de propuestas → evaluación → adjudicación o declaratoria
desierta → contrato. El DBC vigente para obras se aprueba por RM N° 058 del 07/03/2025.

Cronograma del proceso: 13 actividades, de la publicación (26/11/2026) a la entrega definitiva prevista
(12/04/2027). Hitos con canal mixto presencial + Zoom, con ID y código distintos por reunión.

Volúmenes de obra: 8 ítems, 12.799,37 m² de plataforma, 11.853,52 m² empedrados. El empedrado concentra
el **59,5%** del contrato (Bs 1.358.531,93).

Estructura de los APU de la entidad, con porcentajes fijos: cargas sociales 55% de la mano de obra,
IVA 14,94%, herramientas menores 5%, gastos generales 5%, utilidad 5%, IT 3,09%.

Propuesta: formularios A-1, A-2a/A-2b, A-3 a A-11, B-5, C-1, C-2. Nueve errores **no subsanables**
(descalificación directa). El Formulario C-2 aporta **30 puntos** en 5 criterios; menos de **70 puntos**
en la evaluación técnica descalifica.

Garantías: Seriedad de Propuesta 1% (Bs 22.827,97); Cumplimiento de Contrato 7%; Adicional = diferencia
entre el 85% del referencial y la propuesta adjudicada; Correcta Inversión de Anticipo 100% del anticipo.

Inconsistencias detectadas en las fuentes (son dato del dominio, no error de carga): tres numeraciones
distintas de ítems entre el cuadro de volúmenes, el cuerpo y el índice de las especificaciones técnicas;
el cuadro de hitos cita un "ítem N° 8 — Empedrado" inexistente; el monto del Hito 1 (Bs 467.788,74)
coincide exactamente con la suma de los ítems 1+2+3+4, no con el ítem 4 (Bs 287.985,83).

## Tasks

| ID | Specs | Qué hace | Ruta | Commit |
| --- | --- | --- | --- | --- |
| T1 (f18f607) | S4, S5, S6 | Schema Drizzle del dominio en 5 módulos más enums, 23 tablas: entidad, licitación, documento, ítem de obra con numeración por fuente, plazo tipificado, formulario, criterio de puntaje, garantía, consulta, riesgo, discrepancia. Post-adjudicación modelado sin UI (S6) | `front/src/db/schema/` | f18f607 |
| T2 (ecf8825) | S5 | Lógica de dominio con tests: días restantes y estado de un plazo, validación de tolerancias de garantía, cálculo de puntaje C-2 por rangos, detección de discrepancias entre fuentes. 82 tests | `front/src/domain/` | ecf8825 |
| T3 (3ff0a43) | S2, S3 | Migración y seed con la licitación de empedrado real: ficha, 13 plazos, 8 ítems con 12 referencias por fuente, 15 formularios, 9 errores no subsanables, 5 criterios con 21 rangos, 4 garantías, 8 consultas, 18 riesgos, 7 discrepancias, 10 filas de personal, 8 de equipo, 2 hitos | `front/drizzle/`, `front/src/db/seed/` | 3ff0a43 |
| T4 (70a393d) | S3, S7 | Vista de licitación: ficha del proceso y cronograma de 13 plazos con alertas por proximidad, en hora de Bolivia. Helper S7 con 42 tests, verificado por mutación | `front/src/routes/licitaciones/$cuce.tsx`, `front/src/lib/fecha.ts` | 70a393d |
| T5 (c4e68ed) | S3 | Checklist de 15 formularios con muerte súbita marcada, excepción condicional del A-10, y los 9 errores no subsanables con sus tolerancias | `front/src/routes/licitaciones/$cuce_.propuesta.tsx` | c4e68ed |
| T6 (c4e68ed) | S3 | Matriz de los 30 puntos del C-2 con sus 21 rangos, total calculado desde los datos, umbral de 70 leído de la base, y el hueco de las 4 mejoras como alerta ligada a la consulta 7 | `front/src/routes/licitaciones/$cuce_.propuesta.tsx` | c4e68ed |
| T7 (c4e68ed) | S3, S5 | Consultas con el reloj del 02/12 y destinatario leído de la base, 7 discrepancias ligadas a su consulta (una marcada como acción interna), 18 riesgos agrupados | `front/src/routes/licitaciones/$cuce_.riesgos.tsx` | c4e68ed |
| T8 (70a393d) | S1 | Listado de licitaciones con su próximo plazo y urgencia. El **alta** de una licitación nueva queda fuera de este slice: no se construyó | `front/src/routes/licitaciones/index.tsx` | 70a393d (parcial) |
| T9 (ae925f6) | L17 | Deuda pagada: helpers compartidos de dinero, plazos y etiquetas extraídos; regla día-solo del dominio ahora con test | `front/src/lib/` | ae925f6 |

## Log

- **L1** (request original, verbatim): "Ya tiene la base de todo el stack, lo que quremos es crear un
  plataforma de seguimiento de projectos que parten de una licitacion. Esta plataforma nace como un MVP
  siguiendo la linia de la licitacion de empedrdo. Los dociemntos y informacion son la base de todas las
  licitaciones y quieir ir creanod una aplicacion para hacerle seguimiento. a lo projectos. Date cuewnta
  cual es la base y como funciona una licitacion y la idea es crear una plataforma para subir licitaciones
  y manejar" → luego, al preguntarle dónde estaban los documentos: "/Users/robertoarellano/Desktop/lic-empedrado".
- **L2**: La base encontrada en el repo era infraestructura, no dominio: `front/src/db/schema.ts` sólo
  tenía una tabla `todos` de demo y `GET /api/tenders` del back devolvía `{items:[],total:0}` con un
  comentario de placeholder. El dominio real estaba fuera del repo, en la carpeta de S2.
- **L3**: La carpeta de S2 no era un volcado de PDFs: ya tenía el know-how destilado en 12 documentos
  markdown (`03-know-how/`), los extractos de texto de los 6 originales, y un sitio estático generado.
  Esos 12 documentos son, de hecho, la especificación funcional de la plataforma: cada uno es una vista.
- **L4**: Evidencia de que el markdown suelto ya no alcanza: `09-riesgos-y-dudas.md` lista como pendiente
  identificar `SIN-IDENTIFICAR.pages`, pero el `README.md` de esa misma carpeta ya lo resolvió (era
  `YC2CtA7.pages`, hoy `Convocatoria-publica-Anexo1.pages`, ya exportado a PDF). Doce archivos y ya se
  contradicen entre sí. Ése es el problema que la plataforma resuelve: estado único en vez de copias.
- **L5**: Premisa de S1 corregida con el usuario antes de implementar: la licitación de empedrado todavía
  **no parió un proyecto**. Está en etapa de propuesta, sin contrato ni planillas. Construir primero el
  seguimiento de obra habría dado tablas vacías, validables recién en 2027 y sólo si gana. Mientras tanto
  corre un reloj real: inspección previa el **01/12/2026 08:00**, y no asistir equivale por texto expreso
  del DBC a aceptar todas las condiciones del proceso y del contrato. De ahí la decisión S3.
- **L6**: Un subagente explorador fue bloqueado por la política de seguridad al leer la carpeta de S2
  ("path access not confirmed"). Correcto: la autorización que el usuario dio para esa ruta es de sesión y
  no se hereda a un subagente. Los documentos los leyó el parent, que tenía el permiso explícito.
  No se buscó ninguna vía alternativa para sortear el bloqueo.
- **L7b** (fix previo, commit 1ecd09a): el scaffold traía 3 errores de `tsc` que impedían verificar cualquier trabajo nuevo. Confirmados como preexistentes comparando contra la base con `git stash`, no asumidos. Dos de ellos importaban: `createServerFn` expone `.validator()`, no `.inputValidator()` (verificado contra los tipos instalados en `@tanstack/start-client-core`, no contra la documentación, para que el fix corresponda a la versión real), y `drizzle.config.ts` pasaba un `DATABASE_URL` posiblemente `undefined` donde `Config` exige `string`.
- **L7c** (límite de slice, T1): el commit f18f607 suma 4253 líneas, muy por encima del slice de ~400 líneas revisables. La casi totalidad es la migración SQL **generada** por `drizzle-kit generate` más los tipos inferidos; el código autorado son los 5 módulos del schema. Se deja en un commit porque partir un schema y su migración en slices produciría estados intermedios que no aplican contra la base.
- **L7d** (defecto de modelado corregido al revisar T1): el writer había puesto `unique` en `contratos(licitacionId)`, o sea un contrato por licitación. Es falso para las formas de adjudicación `por_items`, `por_lotes`, `por_tramos` y `por_paquetes`, donde un mismo proceso genera varios contratos con proponentes distintos. No afecta a empedrado, que adjudica por el total, pero el constraint codificaba una suposición falsa y migrar un `unique` después es caro. Reemplazado por un índice.
- **L7**: Entorno de desarrollo: `front/.env.local` está protegido por la política de secretos y no se
  leyó; inspeccionado sólo su host, que apunta a `localhost/mydb`. No había Postgres corriendo, así que se
  arrancó `postgresql@18` de Homebrew. La base de Render **no** se toca: es producción, tiene
  `ipAllowList 0.0.0.0/0` sin resolver (L16 del scaffold) y expira el **2026-12-27**.
- **L8**: El archivo de entorno local contiene el **placeholder del scaffold** (usuario `username`), no credenciales reales. `drizzle-kit migrate` con ese valor devolvía **exit 0 sin crear ninguna tabla**, un falso verde. Se resolvió pasando la URL correcta por variable de entorno en el comando, sin escribir en el archivo protegido; dotenvx respeta la variable ya definida (`injected env (0)`). Queda pendiente para el usuario corregir ese valor.
- **L9** (corrección de una afirmación propia): se le dijo al usuario que la suma en punto flotante de los ítems 1+2+3+4 no daba `467788.74`. Es falso **en el orden presentado**, donde sí da exacto. El writer de T2 lo detectó y se verificó de forma independiente: de los **24 órdenes posibles, 8 dan exacto y 16 derivan** a `467788.74000000005`. La conclusión práctica no cambia (la aritmética va en centavos enteros, y así se pinneó en `dinero.test.ts` sobre los 24 órdenes), pero la afirmación original era incorrecta.
- **L10**: La tolerancia del 0,1% de la garantía se compara con aritmética entera (`faltante * 1000 > requerido`), sin porcentajes en float. Con el monto real de Bs 22.827,97: un faltante de Bs 22,82 es válido y Bs 22,83 no lo es.
- **L12** (hallazgo al verificar T3): la salida de `psql` mostraba la inspección previa a las **09:00** y el
  límite de consultas a las **19:00**, una hora corridas. No era un error de dato: el instante almacenado es
  correcto (01/12 12:00 UTC = 08:00 en Tarija), y `psql` renderizaba en el huso de la sesión,
  `America/Argentina/Buenos_Aires`. De ahí nace S7, que es el requisito realmente peligroso: el dato
  correcto mostrado en el huso equivocado hace llegar tarde a una reunión cuya omisión tiene efecto legal.
- **L13** (decisiones del writer de T3, aceptadas): `documentos.rutaRelativa` es `NOT NULL` y los datos no la
  traían; se derivó como `01-documentos-originales/<nombreArchivo>`, verificando que esos archivos existen con
  ese nombre. `consultas.fechaLimite` también es `NOT NULL`; se tomó del plazo `consultas_escritas`
  (02/12/2026 18:00 -04:00), que es su fuente real. La tarea decía 14 formularios y son **15**, porque A-2a y
  A-2b son filas separadas; el dato no se alteró para que coincidiera con la estimación.
- **L18** (cierre del MVP pre-adjudicación, 27/11/2026): T4-T8 completas en 10 commits. Las cuatro páginas devuelven 200 contra la base sembrada y un CUCE inexistente devuelve 404. 130 tests, `tsc` 0, build 0. Texto visible verificado tras quitar tags y cortar el payload de hidratación por su marca real (26.880 y 32.062 bytes).
- **L19** (dos errores de método propios al verificar T5-T7, corregidos): el primer `grep` exigía que la frase estuviera en un solo nodo de texto sin tags intermedios, y fallaba con `<strong>70</strong> puntos`. El segundo intento usó `sed 's/<script[^>]*>.*<\/script>//g'`, cuyo `.*` greedy sobre un HTML de una sola línea borró el documento completo y devolvió 0 en todos los conteos. En ninguno de los dos casos faltaba el dato. Lección repetida: un verificador que da 0 puede estar roto, y hay que probar el verificador antes de concluir que falta la evidencia.
- **L20** (lo que T8 no cubre): el **alta de una licitación nueva** no se construyó. El listado lee licitaciones existentes, pero cargar otra licitación hoy requiere escribir sus datos como módulo de seed. S1 pide "una plataforma para subir licitaciones", así que esto es la brecha funcional más grande que queda del pedido original.
- **L21** (deuda viva, no bloqueante): las etiquetas en español de consulta, riesgo, discrepancia, severidad y categoría de formulario quedaron dentro de sus rutas en vez de `src/lib/etiquetas.ts`, porque las superficies de los writers no lo incluían. `decimalSinCeros` quedó duplicado parcialmente respecto de `numeroLimpio` de `$cuce.tsx`. La detección de huecos de rango sólo se aplica al criterio 5, identificado por número, y el "7" de la consulta es constante en vez de leerse de la base.
- **L22** (publicación a producción, 27/11/2026): pedido del usuario "ya quiero que esté en prod para que lo pueda ver". Hallazgo que cambió el plan: **el blueprint y los dos servicios siguen la branch `main`**, no la rama de la feature, así que pushear `feat/licitaciones-pre-adjudicacion` no habría deployado nada. Se mergeó a `main` con `--no-ff` (12 commits, ~9.000 líneas de una vez, sin revisión previa; advertido al usuario) y se pusheó con el helper de `gh` en el comando, sin tocar la config global de git, igual que en L12. Commit de merge 3d2868e.
- **L23** (defecto evitado al sembrar producción): la base de producción estaba vacía y, al estar cerrada (L14), ya no se puede sembrar desde la máquina local. El seed se encadenó al `startCommand` después de la migración, pero **el seed por defecto borra y reinserta**: encadenarlo tal cual habría borrado el trabajo real del equipo en cada redeploy. Se agregó el flag `--solo-si-falta`, que no escribe nada si la licitación ya existe. Probado contra la base local marcando a mano la consulta 1 como `enviada`: con el flag queda `enviada` y reporta "ya está cargada: no se tocó nada"; sin el flag vuelve a `borrador` y reporta "reemplazada". `initialDeployHook` era el lugar natural y la propia doc lo nombra para sembrar, pero Render sólo lo ejecuta tras el **primer** deploy exitoso de un servicio y este ya había deployado, así que nunca se dispararía. `preDeployCommand` es de plan pago.
- **L14** (pedido del usuario, 27/11/2026): "como hacemos para que la base de datos no este exposed" — resuelto. `portal-db` estaba accesible desde cualquier IP (`ipAllowList 0.0.0.0/0`, "everywhere"). Causa raíz: el `render.yaml` **nunca declaraba** `ipAllowList`, y el Blueprint spec dice que al omitir el campo Render "retiene los rangos de IP actuales para una base existente"; el archivo no podía cerrarla por sí solo. Verificado contra la doc, no asumido: `property: connectionString` es la URL **de la red privada**, y la allowlist gobierna sólo conexiones externas, que los servicios de la misma región evitan. El usuario eligió "cerrada del todo + migraciones dentro de Render". `preDeployCommand` resultó **limitado a servicios de plan pago** y los dos están en `free`, así que la migración se encadenó al `startCommand` del front con `&&` (una migración fallida debe impedir el arranque, no servir un schema a medias). Aplicado con `render postgres update --clear-ip-allow-list` y declarado en el blueprint para que sea durable. Evidencia posterior: `ipAllowList: []`, base `available`, back `/health` 200, front `/` 200, y un intento externo de `psql` cortado en "SSL connection has been closed unexpectedly" **antes** de llegar a autenticación, lo que prueba bloqueo de red y no de credenciales. Commit 15b442d.
- **L15**: El migrador de producción (`front/src/db/migrate.ts`) usa `drizzle-orm` y no `drizzle-kit`, porque `drizzle.config.ts` importa `dotenv`, que es `devDependency` y puede faltar en un install de producción. `tsx` se movió a `dependencies` por lo mismo. Se descartó `node --experimental-strip-types` (que habría evitado la dependencia) porque es experimental en Node 22, que es lo que corre Render, y no se pudo verificar localmente con Node 24: un fallo ahí dejaría el servicio sin arrancar.
- **L16** (corrección de un criterio de verificación propio): se le pidió al writer de T4 que el detalle no mostrara nunca "09:00". El criterio estaba **mal planteado**: la reunión de aclaración del 03/12 y la presentación de propuestas del 17/12 **son** a las 09:00 en Tarija. El writer lo detectó y verificó S7 correctamente: `01/12/2026 08:00` presente, `01/12/2026 09:00` ausente, y fechas idénticas arrancando el servidor bajo `TZ=America/Argentina/Buenos_Aires`.
- **L17** (deuda técnica declarada por el writer de T4, a pagar antes de T5-T7): `formatearBs`, `calcularPorcentajeDeMonto` y `formatearDiaCalendario` quedaron en `src/lib/fecha.ts`, que no es su lugar, y `resolverPlazo`, `InsigniaUrgencia` y `textoUrgencia` están duplicados entre `index.tsx` y `$cuce.tsx`. Las superficies permitidas no incluían un módulo compartido. Hay que extraerlos antes de agregar más vistas que dupliquen más.
- **L11**: El hueco documentado del Criterio 5 del C-2 (ofertar exactamente **4 mejoras** no cae en ningún rango) se modela como resultado `sin_rango_definido`, nunca como 0 ni como una estimación. `puntajeTotalC2` marca ese criterio como incompleto en vez de contarlo como cero. Es la consulta escrita N° 7.
