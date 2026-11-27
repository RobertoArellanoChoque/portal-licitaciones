import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'

const app = new Hono()

app.use('*', logger())
// Render fills FRONT_HOST from the front service through the blueprint, so CORS
// narrows to that origin without hardcoding a generated URL. FRONTEND_ORIGIN
// overrides it (custom domain, local development).
const allowedOrigin =
  process.env.FRONTEND_ORIGIN ??
  (process.env.FRONT_HOST ? `https://${process.env.FRONT_HOST}` : '*')

app.use('/api/*', cors({ origin: allowedOrigin }))

// Render pings this path to decide whether the instance is live.
app.get('/health', (c) =>
  c.json({ status: 'ok', uptime: process.uptime(), allowedOrigin }),
)

app.get('/api/tenders', (c) =>
  c.json({
    // Placeholder until the Drizzle schema in front/ is wired up.
    items: [],
    total: 0,
  }),
)

// Render injects PORT. Falling back keeps local runs working.
const port = Number(process.env.PORT ?? 3001)

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`back listening on :${info.port}`)
})
