import { format } from 'date-fns'
import type { Order, OrderLineItem } from '../types/ordering'

export type TableOrderGroup = {
  tableKey: string
  tableId: string | null
  tableNumber: string
  orders: Order[]
  combinedItems: Array<{
    menuItemId: string
    name: string
    quantity: number
    unitPricePaise: number
    lineTotalPaise: number
  }>
  subtotalPaise: number
  discountPaise: number
  taxPaise: number
  totalPaise: number
  customerName?: string
  customerPhone?: string
  hasPendingVerification: boolean
  pendingMethod?: 'upi' | 'cash' | 'card'
  latestOrderAt: string
}

/**
 * Groups all active / unpaid orders by table so multiple orders placed
 * 10+ minutes apart at the same table appear together with one combined bill.
 */
export function groupUnpaidOrdersByTable(orders: Order[]): TableOrderGroup[] {
  const unpaidOrders = orders.filter(
    o =>
      !['rejected', 'cancelled', 'completed'].includes(o.status) &&
      o.paymentStatus !== 'verified'
  )

  const groups = new Map<string, Order[]>()
  for (const order of unpaidOrders) {
    const key = order.tableNumber ? `table:${order.tableNumber}` : `walkin:${order.id}`
    const list = groups.get(key) || []
    list.push(order)
    groups.set(key, list)
  }

  const result: TableOrderGroup[] = []
  for (const [tableKey, groupOrders] of groups.entries()) {
    const sorted = [...groupOrders].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    )

    const itemMap = new Map<
      string,
      {
        menuItemId: string
        name: string
        quantity: number
        unitPricePaise: number
        lineTotalPaise: number
      }
    >()

    let subtotalPaise = 0
    let discountPaise = 0
    let taxPaise = 0
    let totalPaise = 0
    let customerName: string | undefined
    let customerPhone: string | undefined
    let hasPendingVerification = false
    let pendingMethod: 'upi' | 'cash' | 'card' | undefined

    for (const order of sorted) {
      subtotalPaise += order.bill.subtotalPaise
      discountPaise += order.bill.discountPaise
      taxPaise += order.bill.taxPaise
      totalPaise += order.bill.totalPaise
      if (order.customerName) customerName = order.customerName
      if (order.customerPhone) customerPhone = order.customerPhone
      if (order.paymentStatus === 'pending_verification') {
        hasPendingVerification = true
        pendingMethod = order.paymentMethod
      }

      for (const line of order.items) {
        const key = `${line.menuItemId}:${line.unitPricePaise}`
        const existing = itemMap.get(key)
        if (existing) {
          existing.quantity += line.quantity
          existing.lineTotalPaise += line.lineTotalPaise
        } else {
          itemMap.set(key, {
            menuItemId: line.menuItemId,
            name: line.name,
            quantity: line.quantity,
            unitPricePaise: line.unitPricePaise,
            lineTotalPaise: line.lineTotalPaise,
          })
        }
      }
    }

    const first = sorted[0]
    const last = sorted[sorted.length - 1]
    result.push({
      tableKey,
      tableId: first.tableId ?? null,
      tableNumber: first.tableNumber || 'Walk-in',
      orders: sorted,
      combinedItems: Array.from(itemMap.values()),
      subtotalPaise,
      discountPaise,
      taxPaise,
      totalPaise,
      customerName,
      customerPhone,
      hasPendingVerification,
      pendingMethod,
      latestOrderAt: last.createdAt,
    })
  }

  return result.sort((a, b) => a.tableNumber.localeCompare(b.tableNumber, undefined, { numeric: true }))
}

/**
 * Converts a TableOrderGroup into a synthetic combined Order for PrintableBillModal.
 */
export function buildCombinedBillOrder(group: TableOrderGroup): Order {
  const combinedLines: OrderLineItem[] = group.combinedItems.map((item, idx) => ({
    id: `combined-${idx}-${item.menuItemId}`,
    menuItemId: item.menuItemId,
    name: item.name,
    unitPricePaise: item.unitPricePaise,
    quantity: item.quantity,
    lineTotalPaise: item.lineTotalPaise,
    isVeg: true,
  }))

  const first = group.orders[0]
  return {
    id: `combined-${group.tableNumber}-${first.id}`,
    orderReference:
      group.orders.length > 1
        ? `TBL-${group.tableNumber} (${group.orders.length} orders)`
        : first.orderReference,
    restaurantId: first.restaurantId,
    tableId: group.tableId,
    tableNumber: group.tableNumber === 'Walk-in' ? null : group.tableNumber,
    customerName: group.customerName,
    customerPhone: group.customerPhone,
    status: 'served',
    paymentStatus: 'unpaid',
    items: combinedLines,
    bill: {
      subtotalPaise: group.subtotalPaise,
      discountPaise: group.discountPaise,
      taxPaise: group.taxPaise,
      totalPaise: group.totalPaise,
      gstRateBps: first.bill.gstRateBps,
    },
    statusHistory: [],
    createdAt: first.createdAt,
    updatedAt: group.latestOrderAt,
  }
}

export function downloadDailyAnalyticsCsv(
  dailyRows: Array<{
    dateKey: string
    dateLabel: string
    orderCount: number
    upiPaise: number
    cashPaise: number
    totalPaise: number
  }>
): void {
  const header = ['Date', 'Paid Orders', 'UPI / QR (INR)', 'Cash Counter (INR)', 'Total (INR)']
  const lines = dailyRows.map(row => [
    `"${row.dateLabel}"`,
    row.orderCount,
    (row.upiPaise / 100).toFixed(2),
    (row.cashPaise / 100).toFixed(2),
    (row.totalPaise / 100).toFixed(2),
  ])
  const csv = [header.join(','), ...lines.map(l => l.join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `dhrutis-earnings-${format(new Date(), 'yyyy-MM-dd')}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
