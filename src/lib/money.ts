/**
 * Integer paise money utilities.
 * All monetary calculations use integer paise (1 INR = 100 paise) to prevent floating-point drift.
 */

export function inrToPaise(rupees: number): number {
  return Math.round(rupees * 100)
}

export function formatPaise(paise: number, symbol = '₹'): string {
  const safePaise = Math.round(paise)
  const isNegative = safePaise < 0
  const abs = Math.abs(safePaise)
  const rupees = Math.floor(abs / 100)
  const rem = abs % 100
  const formatted = rem === 0 ? `${rupees}` : `${rupees}.${rem.toString().padStart(2, '0')}`
  return `${isNegative ? '-' : ''}${symbol}${formatted}`
}

export function calculateLineTotalPaise(unitPricePaise: number, quantity: number): number {
  return Math.round(unitPricePaise) * Math.max(0, Math.floor(quantity))
}

export function calculateGstPaise(taxablePaise: number, gstRateBps: number): number {
  if (taxablePaise <= 0 || gstRateBps <= 0) return 0
  return Math.round((taxablePaise * gstRateBps) / 10000)
}
