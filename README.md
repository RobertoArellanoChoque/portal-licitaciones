# portal-licitaciones

Monorepo del portal de licitaciones. Se despliega en Render con el Blueprint `render.yaml` de la raiz.

## Estructura

| Carpeta | Que es | Como se despliega |
| --- | --- | --- |
| `front/` | Aplicacion TanStack Start (React, SSR y server functions) con Drizzle, TanStack Query y shadcn/ui | Web service Node en Render, build con Nitro |
| `back/` | API HTTP con Hono sobre Node | Web service Node en Render |
| `odd/` | Documentos de trabajo: especificaciones y tareas | no se despliega |

TanStack Start ya resuelve SSR y server functions, asi que `front/` puede hablar con la base de datos
por su cuenta. `back/` existe como API separada para consumidores externos (app movil, integraciones
con RUPE o SICOES, trabajos programados).

## Desarrollo local

```bash
cd front && npm install && npm run dev   # http://localhost:3000
cd back  && npm install && npm run dev   # http://localhost:3001
```

## Despliegue

Los tres recursos (los dos web services y el Postgres) estan declarados en `render.yaml`.
Para validar el archivo antes de pushear:

```bash
render blueprints validate ./render.yaml
```

Render provee la variable `PORT` en tiempo de ejecucion y las dos aplicaciones la leen.
Los valores secretos se cargan en el dashboard de Render, nunca en `render.yaml`.

> La base de datos esta en el plan free de Render, que **expira 30 dias despues de creada**.
> Antes de esa fecha hay que pasarla a un plan pago o migrarla, o se borra.
