import { restaurantConfig } from '../config/restaurant'
import { calculateLineTotalPaise, inrToPaise } from '../lib/money'
import type { CartLine } from '../types'
import type { GuestLocation, Order, OrderLineItem, OrderStatus, PaymentMethod } from '../types/ordering'
import { billingService } from './billingService'
import { menuService } from './menuService'
import { settingsService } from './settingsService'
import { tableService } from './tableService'

const ORDERS_STORAGE_KEY = 'dhrutis_orders_v1'

export type CreateOrderInput = {
  tableId?: string | null
  tableNumber: string | null
  lines: CartLine[]
  customerName?: string
  customerPhone?: string
  guestLocation?: GuestLocation
  orderNotes?: string
}

export interface OrderRepository {
  listOrders(): Order[]
  getOrderById(orderId: string): Order | undefined
  createOrder(input: CreateOrderInput): Order
  updateOrderItemsAndDiscount(
    orderId: string,
    items: Array<{
      menuItemId: string
      name?: string
      unitPricePaise?: number
      quantity: number
      instructions?: string
    }>,
    discountPaise: number,
    actorName?: string
  ): Order
  transitionStatus(
    orderId: string,
    nextStatus: OrderStatus,
    actorName: string,
    note?: string
  ): Order
  markBillSent(orderId: string, actorName: string): Order
  submitCustomerPayment(
    orderId: string,
    paymentReference?: string,
    method?: PaymentMethod
  ): Order
  verifyOrderPayment(orderId: string, actorName: string, method?: PaymentMethod): Order
  resetDemoOrders(): Order[]
}

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_approval: ['approved', 'rejected', 'cancelled'],
  approved: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['served', 'completed'],
  served: ['completed'],
  completed: [],
  rejected: [],
  cancelled: [],
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function generateOrderReference(): string {
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `DHR-${hh}${mm}-${rand}`
}

function loadOrdersFromStorage(): Order[] {
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Order[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveOrdersToStorage(orders: Order[]): void {
  try {
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders))
  } catch {
    throw new Error('Unable to save order to local browser storage.')
  }
}

export const orderService: OrderRepository = {
  listOrders(): Order[] {
    return loadOrdersFromStorage().sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  },

  getOrderById(orderId: string): Order | undefined {
    return loadOrdersFromStorage().find(order => order.id === orderId)
  },

  createOrder(input: CreateOrderInput): Order {
    if (!input.lines || input.lines.length === 0) {
      throw new Error('Cannot submit an empty order.')
    }

    const rawTableCode = input.tableNumber?.trim() || null
    if (!rawTableCode) {
      throw new Error('Invalid entry: Please scan a valid table QR code before placing an order.')
    }

    const tableRecord = tableService.getTableByCode(rawTableCode)
    if (!tableRecord) {
      throw new Error(`Invalid table: Table "${rawTableCode}" is not recognized. Please ask your server.`)
    }
    if (input.tableId && input.tableId !== tableRecord.id) {
      throw new Error('Invalid table: Table assignment mismatch. Please reload via your table QR code.')
    }
    if (!tableRecord.active) {
      throw new Error(`Table unavailable: Table ${tableRecord.code} is currently inactive. Please contact staff.`)
    }

    const resolvedTableId = tableRecord.id
    const resolvedTableNumber = tableRecord.code

    const latestMenuItems = menuService.getMenuItems()
    const menuMap = new Map(latestMenuItems.map(item => [item.id, item]))

    // Enforce availability and latest authoritative pricing
    for (const line of input.lines) {
      const authoritativeItem = menuMap.get(line.item.id)
      if (!authoritativeItem) {
        throw new Error(`"${line.item.name}" is no longer on the menu.`)
      }
      if (authoritativeItem.isAvailable === false || authoritativeItem.available === false) {
        throw new Error(
          `"${authoritativeItem.name}" is currently unavailable. Please remove it from your cart to continue.`
        )
      }
      if (line.item.price !== authoritativeItem.price) {
        throw new Error(
          `Price for "${authoritativeItem.name}" changed from ₹${line.item.price} to ₹${authoritativeItem.price}. Please confirm updated prices in your cart.`
        )
      }
    }

    const orderItems: OrderLineItem[] = input.lines.map(line => {
      const authoritativeItem = menuMap.get(line.item.id)!
      const quantity = Math.max(1, Math.floor(line.quantity))
      const unitPricePaise = inrToPaise(authoritativeItem.price)
      return {
        id: generateId(),
        menuItemId: authoritativeItem.id,
        name: authoritativeItem.name,
        unitPricePaise,
        quantity,
        lineTotalPaise: calculateLineTotalPaise(unitPricePaise, quantity),
        instructions: line.instructions?.trim() || undefined,
        isVeg: authoritativeItem.isVeg,
      }
    })

    const currentSettings = settingsService.getSettings()
    const gstRateBps = currentSettings.gstEnabled
      ? Math.round((currentSettings.gstRatePercent ?? 5) * 100)
      : 0
    const bill = billingService.calculateBill(orderItems, 0, gstRateBps)
    const now = new Date().toISOString()

    const autoApprove = Boolean(currentSettings.autoApproveOrders)
    const initialStatus: OrderStatus = autoApprove ? 'approved' : 'pending_approval'

    const newOrder: Order = {
      id: generateId(),
      orderReference: generateOrderReference(),
      viewToken: generateId().replace(/-/g, ''),
      restaurantId: restaurantConfig.id,
      tableId: resolvedTableId,
      tableNumber: resolvedTableNumber,
      customerName: input.customerName?.trim() || undefined,
      customerPhone: input.customerPhone?.trim() || undefined,
      guestLocation: input.guestLocation,
      orderNotes: input.orderNotes?.trim() || undefined,
      status: initialStatus,
      paymentStatus: 'unpaid',
      items: orderItems,
      bill,
      statusHistory: [
        {
          id: generateId(),
          fromStatus: null,
          toStatus: initialStatus,
          changedAt: now,
          changedBy: `Table ${resolvedTableNumber} Guest`,
          note: autoApprove
            ? 'Order auto-approved; sent directly to kitchen.'
            : 'Order submitted by customer; awaiting owner approval.',
        },
      ],
      createdAt: now,
      updatedAt: now,
      isDemoSeed: false,
    }

    const existing = loadOrdersFromStorage()
    saveOrdersToStorage([newOrder, ...existing])
    return newOrder
  },

  updateOrderItemsAndDiscount(
    orderId: string,
    items: Array<{
      menuItemId: string
      name?: string
      unitPricePaise?: number
      quantity: number
      instructions?: string
    }>,
    discountPaise: number,
    actorName = 'Owner (Demo)'
  ): Order {
    const orders = loadOrdersFromStorage()
    const index = orders.findIndex(o => o.id === orderId)
    if (index === -1) throw new Error('Order not found.')

    const current = orders[index]
    if (
      current.paymentStatus === 'verified' ||
      ['completed', 'rejected', 'cancelled'].includes(current.status)
    ) {
      throw new Error('Completed or paid orders cannot be edited.')
    }
    if (items.length === 0) {
      throw new Error('An order must have at least one item. Reject the order instead.')
    }

    const menuMap = new Map(menuService.getMenuItems().map(item => [item.id, item]))
    const updatedItems: OrderLineItem[] = items.map(entry => {
      const menuItem = menuMap.get(entry.menuItemId)
      const existingLine = current.items.find(i => i.menuItemId === entry.menuItemId)
      const unitPricePaise = menuItem
        ? inrToPaise(menuItem.price)
        : typeof entry.unitPricePaise === 'number' && entry.unitPricePaise >= 0
          ? Math.round(entry.unitPricePaise)
          : existingLine?.unitPricePaise || 0
      const quantity = Math.max(1, Math.floor(entry.quantity))

      return {
        id: existingLine?.id || generateId(),
        menuItemId: entry.menuItemId,
        name: menuItem?.name || entry.name?.trim() || existingLine?.name || 'Custom Item',
        unitPricePaise,
        quantity,
        lineTotalPaise: calculateLineTotalPaise(unitPricePaise, quantity),
        instructions: entry.instructions?.trim() || undefined,
        isVeg: menuItem?.isVeg ?? existingLine?.isVeg ?? true,
      }
    })

    const currentSettings = settingsService.getSettings()
    const gstRateBps = currentSettings.gstEnabled
      ? Math.round((currentSettings.gstRatePercent ?? 5) * 100)
      : current.bill.gstRateBps
    const bill = billingService.calculateBill(updatedItems, discountPaise, gstRateBps)
    const now = new Date().toISOString()

    const updatedOrder: Order = {
      ...current,
      items: updatedItems,
      bill,
      updatedAt: now,
      statusHistory: [
        ...current.statusHistory,
        {
          id: generateId(),
          fromStatus: current.status,
          toStatus: current.status,
          changedAt: now,
          changedBy: actorName,
          note: 'Order items or discount adjusted prior to approval.',
        },
      ],
    }

    orders[index] = updatedOrder
    saveOrdersToStorage(orders)
    return updatedOrder
  },

  transitionStatus(
    orderId: string,
    nextStatus: OrderStatus,
    actorName: string,
    note?: string
  ): Order {
    const orders = loadOrdersFromStorage()
    const index = orders.findIndex(o => o.id === orderId)
    if (index === -1) throw new Error('Order not found.')

    const current = orders[index]
    const allowed = VALID_TRANSITIONS[current.status] || []
    if (!allowed.includes(nextStatus)) {
      throw new Error(`Invalid status transition from "${current.status}" to "${nextStatus}".`)
    }

    if (nextStatus === 'rejected' && (!note || note.trim().length === 0)) {
      throw new Error('Please provide a reason when rejecting an order.')
    }

    const now = new Date().toISOString()
    const updatedOrder: Order = {
      ...current,
      status: nextStatus,
      rejectionReason: nextStatus === 'rejected' ? note?.trim() : current.rejectionReason,
      updatedAt: now,
      statusHistory: [
        ...current.statusHistory,
        {
          id: generateId(),
          fromStatus: current.status,
          toStatus: nextStatus,
          changedAt: now,
          changedBy: actorName,
          note: note?.trim() || undefined,
        },
      ],
    }

    orders[index] = updatedOrder
    saveOrdersToStorage(orders)
    return updatedOrder
  },

  markBillSent(orderId: string, actorName: string): Order {
    const orders = loadOrdersFromStorage()
    const index = orders.findIndex(o => o.id === orderId)
    if (index === -1) throw new Error('Order not found.')

    const current = orders[index]
    const now = new Date().toISOString()
    const updatedOrder: Order = {
      ...current,
      billSentAt: now,
      updatedAt: now,
      statusHistory: [
        ...current.statusHistory,
        {
          id: generateId(),
          fromStatus: current.status,
          toStatus: current.status,
          changedAt: now,
          changedBy: actorName,
          note: current.customerPhone
            ? `Bill & payment QR sent to WhatsApp (${current.customerPhone}).`
            : 'Bill marked as sent to guest.',
        },
      ],
    }

    orders[index] = updatedOrder
    saveOrdersToStorage(orders)
    return updatedOrder
  },

  submitCustomerPayment(
    orderId: string,
    paymentReference?: string,
    method: PaymentMethod = 'upi'
  ): Order {
    const orders = loadOrdersFromStorage()
    const index = orders.findIndex(o => o.id === orderId)
    if (index === -1) throw new Error('Order not found.')

    const current = orders[index]
    const now = new Date().toISOString()
    const isCash = method === 'cash'
    const updatedOrder: Order = {
      ...current,
      paymentStatus: 'pending_verification',
      paymentMethod: method,
      paymentReference:
        paymentReference?.trim() ||
        `${isCash ? 'CASH' : 'UPI'}-${current.orderReference}`,
      updatedAt: now,
      statusHistory: [
        ...current.statusHistory,
        {
          id: generateId(),
          fromStatus: current.status,
          toStatus: current.status,
          changedAt: now,
          changedBy: current.tableNumber ? `Table ${current.tableNumber} Guest` : 'Guest',
          note: isCash
            ? 'Customer selected Cash payment at the counter; awaiting owner confirmation.'
            : 'Customer marked UPI payment as completed; awaiting verification.',
        },
      ],
    }

    orders[index] = updatedOrder
    saveOrdersToStorage(orders)
    return updatedOrder
  },

  verifyOrderPayment(orderId: string, actorName: string, method: PaymentMethod = 'upi'): Order {
    const orders = loadOrdersFromStorage()
    const index = orders.findIndex(o => o.id === orderId)
    if (index === -1) throw new Error('Order not found.')

    const current = orders[index]
    const now = new Date().toISOString()
    const nextStatus: OrderStatus =
      current.status === 'served' || current.status === 'ready' ? 'completed' : current.status

    const updatedOrder: Order = {
      ...current,
      status: nextStatus,
      paymentStatus: 'verified',
      paymentMethod: method,
      paidAt: now,
      updatedAt: now,
      statusHistory: [
        ...current.statusHistory,
        {
          id: generateId(),
          fromStatus: current.status,
          toStatus: nextStatus,
          changedAt: now,
          changedBy: actorName,
          note: `Payment verified (${method.toUpperCase()}).`,
        },
      ],
    }

    orders[index] = updatedOrder
    saveOrdersToStorage(orders)
    return updatedOrder
  },

  resetDemoOrders(): Order[] {
    saveOrdersToStorage([])
    return []
  },
}
