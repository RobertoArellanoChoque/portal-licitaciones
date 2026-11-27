import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'

const app = new Hono()

app.use('*', logger())
// FRONTEND_ORIGIN is the public origin of the front service, set by the blueprint.
// Do not derive it from FRONT_HOST: that one is the Render private-network host
// ("front-rqnl", no domain), which is valid for server-to-server calls but is not
// a browser Origin and would never match a CORS request.
const allowedOrigin = process.env.FRONTEND_ORIGIN ?? '*'

// Private-network base URL for back -> front calls that never touch the browser.
export const frontInternalUrl = process.env.FRONT_HOST
  ? `http://${process.env.FRONT_HOST}`
  : null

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
