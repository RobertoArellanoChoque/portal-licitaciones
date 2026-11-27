import { createFileRoute, redirect } from '@tanstack/react-router'

/**
 * The root sends visitors to the tender list.
 *
 * This exists because the scaffold's landing page stayed in place after the
 * portal was built, and nothing on it linked to /licitaciones: the pages were
 * only reachable by typing the URL by hand, which is the same as not being
 * delivered. There is no second product here, so the root is the list.
 */
export const Route = createFileRoute('/')({
  beforeLoad: () => {
    throw redirect({ to: '/licitaciones' })
  },
})
