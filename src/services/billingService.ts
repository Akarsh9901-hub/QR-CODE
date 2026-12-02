import { calculateGstPaise, calculateLineTotalPaise } from '../lib/money'
import type { OrderBillSummary, OrderLineItem } from '../types/ordering'

/**
 * Pure integer-paise billing calculations.
 * Replace or extend with server-verified GST rates when Supabase backend is connected.
 */
export const billingService = {
  calculateBill(
    items: OrderLineItem[],
    discountPaise = 0,
    gstRateBps = 0
  ): OrderBillSummary {
    const subtotalPaise = items.reduce(
      (sum, item) => sum + calculateLineTotalPaise(item.unitPricePaise, item.quantity),
      0
    )
    const safeDiscount = Math.max(0, Math.min(Math.round(discountPaise), subtotalPaise))
    const taxablePaise = Math.max(0, subtotalPaise - safeDiscount)
    const taxPaise = calculateGstPaise(taxablePaise, gstRateBps)
    const totalPaise = taxablePaise + taxPaise

    return {
      subtotalPaise,
      discountPaise: safeDiscount,
      taxPaise,
      totalPaise,
      gstRateBps,
    }
  },
}
