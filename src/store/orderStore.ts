import { create } from 'zustand'
import { pushCloudState } from '../lib/cloudSync'
import { orderService, type CreateOrderInput } from '../services/orderService'
import type { Order, OrderStatus, PaymentMethod } from '../types/ordering'

const ACTIVE_CUSTOMER_ORDER_KEY = 'dhrutis_active_customer_order_id_v1'
export const ORDER_SYNC_CHANNEL = 'dhrutis_orders_sync_v1'

function broadcastOrderChange(orders?: Order[]): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(ORDER_SYNC_CHANNEL)
      channel.postMessage({ type: 'orders_updated', timestamp: Date.now() })
      channel.close()
    }
  } catch {
    // Ignore BroadcastChannel errors in restricted environments
  }
  if (orders) {
    void pushCloudState('orders', orders)
  }
}

function loadActiveCustomerOrderId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_CUSTOMER_ORDER_KEY)
  } catch {
    return null
  }
}

function saveActiveCustomerOrderId(orderId: string | null): void {
  try {
    if (orderId) {
      window.localStorage.setItem(ACTIVE_CUSTOMER_ORDER_KEY, orderId)
    } else {
      window.localStorage.removeItem(ACTIVE_CUSTOMER_ORDER_KEY)
    }
  } catch {
    // Ignore storage errors
  }
}

type OrderState = {
  orders: Order[]
  activeCustomerOrderId: string | null
  refreshOrders: () => void
  hydrateFromCloud: (cloudOrders: Order[]) => void
  setActiveCustomerOrderId: (orderId: string | null) => void
  submitCustomerOrder: (input: CreateOrderInput) => Order
  editPendingOrder: (
    orderId: string,
    items: Array<{
      menuItemId: string
      name?: string
      unitPricePaise?: number
      quantity: number
      instructions?: string
    }>,
    discountPaise: number
  ) => Order
  transitionOrderStatus: (
    orderId: string,
    nextStatus: OrderStatus,
    actorName: string,
    note?: string
  ) => Order
  markBillSent: (orderId: string, actorName: string) => Order
  submitCustomerPayment: (
    orderId: string,
    paymentReference?: string,
    method?: PaymentMethod
  ) => Order
  verifyOrderPayment: (orderId: string, actorName: string, method?: PaymentMethod) => Order
  resetAllDemoOrders: () => void
}

export const useOrderStore = create<OrderState>((set) => ({
  orders: orderService.listOrders(),
  activeCustomerOrderId: loadActiveCustomerOrderId(),

  refreshOrders: () => {
    set({ orders: orderService.listOrders() })
  },

  hydrateFromCloud: (cloudOrders: Order[]) => {
    if (!Array.isArray(cloudOrders)) return
    try {
      window.localStorage.setItem('dhrutis_orders_v1', JSON.stringify(cloudOrders))
    } catch {
      // Ignore storage errors
    }
    set({ orders: orderService.listOrders() })
  },

  setActiveCustomerOrderId: (orderId: string | null) => {
    saveActiveCustomerOrderId(orderId)
    set({ activeCustomerOrderId: orderId })
  },

  submitCustomerOrder: (input: CreateOrderInput) => {
    const created = orderService.createOrder(input)
    const nextOrders = orderService.listOrders()
    saveActiveCustomerOrderId(created.id)
    set({
      orders: nextOrders,
      activeCustomerOrderId: created.id,
    })
    broadcastOrderChange(nextOrders)
    return created
  },

  editPendingOrder: (orderId, items, discountPaise) => {
    const updated = orderService.updateOrderItemsAndDiscount(orderId, items, discountPaise)
    const nextOrders = orderService.listOrders()
    set({ orders: nextOrders })
    broadcastOrderChange(nextOrders)
    return updated
  },

  transitionOrderStatus: (orderId, nextStatus, actorName, note) => {
    const updated = orderService.transitionStatus(orderId, nextStatus, actorName, note)
    const nextOrders = orderService.listOrders()
    set({ orders: nextOrders })
    broadcastOrderChange(nextOrders)
    return updated
  },

  markBillSent: (orderId, actorName) => {
    const updated = orderService.markBillSent(orderId, actorName)
    const nextOrders = orderService.listOrders()
    set({ orders: nextOrders })
    broadcastOrderChange(nextOrders)
    return updated
  },

  submitCustomerPayment: (orderId, paymentReference, method) => {
    const updated = orderService.submitCustomerPayment(orderId, paymentReference, method)
    const nextOrders = orderService.listOrders()
    set({ orders: nextOrders })
    broadcastOrderChange(nextOrders)
    return updated
  },

  verifyOrderPayment: (orderId, actorName, method) => {
    const updated = orderService.verifyOrderPayment(orderId, actorName, method)
    const nextOrders = orderService.listOrders()
    set({ orders: nextOrders })
    broadcastOrderChange(nextOrders)
    return updated
  },

  resetAllDemoOrders: () => {
    orderService.resetDemoOrders()
    saveActiveCustomerOrderId(null)
    set({ orders: [], activeCustomerOrderId: null })
    broadcastOrderChange([])
  },
}))
