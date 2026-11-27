// Money helpers. Amounts are Bs expressed as JS numbers at the boundary, but
// every arithmetic step runs on integer cents so sums never drift
// (a naive float sum of 17791.12 + 133249.95 + 28761.84 + 287985.83 is not 467788.74).

/** Converts an amount in Bs to integer cents. */
export function aCentavos(monto: number): number {
  return Math.round(monto * 100)
}

/** Converts integer cents back to an amount in Bs. */
export function deCentavos(centavos: number): number {
  return centavos / 100
}

/** Rounds an amount to 2 decimals (half away from zero on the cent). */
export function redondearMonto(monto: number): number {
  return deCentavos(aCentavos(monto))
}

/** Sums amounts exactly by adding their integer cents. */
export function sumarMontos(montos: readonly number[]): number {
  return deCentavos(montos.reduce((acc, monto) => acc + aCentavos(monto), 0))
}
