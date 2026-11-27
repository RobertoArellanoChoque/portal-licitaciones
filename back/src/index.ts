import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'

const app = new Hono()

app.use('*', logger())
app.use(
  '/api/*',
  cors({
    // Set FRONTEND_ORIGIN in Render to the front service URL.
    origin: process.env.FRONTEND_ORIGIN ?? '*',
  }),
)

// Render pings this path to decide whether the instance is live.
app.get('/health', (c) => c.json({ status: 'ok', uptime: process.uptime() }))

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
