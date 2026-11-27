import { pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'

// Demo table used by src/routes/demo/drizzle.tsx. Kept as-is.
export const todos = pgTable('todos', {
  id: serial().primaryKey(),
  title: text().notNull(),
  createdAt: timestamp('created_at').defaultNow(),
})

// Domain schema. Everything is re-exported here because drizzle-kit and
// drizzle(url, { schema }) read tables, enums and relations from this module.
export * from './schema/enums.ts'
export * from './schema/licitacion.ts'
export * from './schema/obra.ts'
export * from './schema/propuesta.ts'
export * from './schema/gestion.ts'
export * from './schema/ejecucion.ts'
