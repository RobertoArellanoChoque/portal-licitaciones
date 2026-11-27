// Money display. Amounts arrive from Postgres `numeric` as strings ("2282796.61")
// and are formatted as text with BigInt arithmetic: no float ever touches a
// displayed amount.

const DECIMAL = /^(-?)(\d+)(?:\.(\d+))?$/

/** Splits a decimal string into sign, integer digits and fraction digits. */
function descomponerDecimal(texto: string, maxDecimales: number) {
  const m = DECIMAL.exec(texto)
  if (!m) throw new RangeError(`Importe no válido: "${texto}"`)
  const [, signo, entero, fraccion = ''] = m
  if (fraccion.length > maxDecimales) {
    throw new RangeError(`Importe con más de ${maxDecimales} decimales: "${texto}"`)
  }
  return { negativo: signo === '-', entero, fraccion: fraccion.padEnd(maxDecimales, '0') }
}

/** `centavos` (integer, may be negative) -> "1234567.89". */
function centavosATexto(centavos: bigint): string {
  const negativo = centavos < 0n
  const digitos = (negativo ? -centavos : centavos).toString().padStart(3, '0')
  const texto = `${digitos.slice(0, -2)}.${digitos.slice(-2)}`
  return negativo ? `-${texto}` : texto
}

/** Formats a `numeric` string as Bolivian currency: "Bs 2.282.796,61". */
export function formatearBs(monto: string): string {
  const { negativo, entero, fraccion } = descomponerDecimal(monto, 2)
  const miles = entero.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `Bs ${negativo ? '-' : ''}${miles},${fraccion}`
}

/**
 * `porcentaje`% of `monto`, rounded half up to the cent, as a `numeric`-style
 * string ("1940377.12"). `porcentaje` is a percentage such as "85.0000".
 */
export function calcularPorcentajeDeMonto(monto: string, porcentaje: string): string {
  const m = descomponerDecimal(monto, 2)
  const p = descomponerDecimal(porcentaje, 4)
  const centavos = BigInt(`${m.negativo ? '-' : ''}${m.entero}${m.fraccion}`)
  const pct4 = BigInt(`${p.negativo ? '-' : ''}${p.entero}${p.fraccion}`)
  // cents * (pct4 / 10^4) / 100, rounded half away from zero.
  const divisor = 1_000_000n
  const producto = centavos * pct4
  const mitad = divisor / 2n
  const resultado =
    producto >= 0n ? (producto + mitad) / divisor : -((-producto + mitad) / divisor)
  return centavosATexto(resultado)
}
