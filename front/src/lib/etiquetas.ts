/**
 * Spanish labels for domain enum values, shown to the bidding team in Tarija.
 *
 * These live in one place because the same enum is rendered by several views,
 * and a label drifting between two screens is how a tender's state gets
 * misread. The keys mirror the pgEnum values in src/db/schema/enums.ts.
 */

/** estado_licitacion */
export const ETIQUETA_ESTADO: Record<string, string> = {
  borrador: 'Borrador',
  vigente: 'Vigente',
  en_evaluacion: 'En evaluación',
  adjudicada: 'Adjudicada',
  desierta: 'Desierta',
  anulada: 'Anulada',
  contratada: 'Contratada',
}

/** Reads an enum value through its label map, falling back to the raw value
 * so an enum added to the schema without a label here is visible rather than
 * silently blank. */
export function etiquetar(mapa: Record<string, string>, valor: string): string {
  return mapa[valor] ?? valor
}
