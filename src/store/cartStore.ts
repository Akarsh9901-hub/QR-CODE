import { create } from 'zustand'
import { calculateLineTotalPaise, inrToPaise } from '../lib/money'
import { menuService } from '../services/menuService'
import type { CartLine, MenuItem } from '../types'

const STORAGE_KEY_PREFIX = 'dhrutis_cart_v1'

function getStorageKey(tableNumber: string | null): string | null {
  if (!tableNumber) return null
  return `${STORAGE_KEY_PREFIX}_${tableNumber}`
}

function loadCart(tableNumber: string | null): CartLine[] {
  try {
    const key = getStorageKey(tableNumber)
    if (!key) return []
    const raw = window.localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Array<{
      id: string
      quantity: number
      priceAtAdd?: number
      instructions?: string
    }>
    if (!Array.isArray(parsed)) return []

    const itemMap = new Map(menuService.getMenuItems().map(item => [item.id, item]))
    return parsed.flatMap(entry => {
      const item = itemMap.get(entry.id)
      if (!item || typeof entry.quantity !== 'number' || entry.quantity <= 0) return []
      const recordedItem =
        typeof entry.priceAtAdd === 'number' ? { ...item, price: entry.priceAtAdd } : item
      return [
        {
          item: recordedItem,
          quantity: Math.floor(entry.quantity),
          instructions: typeof entry.instructions === 'string' ? entry.instructions : undefined,
        },
      ]
    })
  } catch {
    return []
  }
}

function persistCart(tableNumber: string | null, lines: CartLine[]): void {
  try {
    const key = getStorageKey(tableNumber)
    if (!key) return
    const serialized = lines.map(line => ({
      id: line.item.id,
      quantity: line.quantity,
      priceAtAdd: line.item.price,
      instructions: line.instructions,
    }))
    window.localStorage.setItem(key, JSON.stringify(serialized))
  } catch {
    // Ignore storage errors
  }
}

type CartState = {
  tableNumber: string | null
  lines: CartLine[]
  initForTable: (tableNumber: string | null) => void
  addItem: (item: MenuItem) => void
  decrementItem: (id: string) => void
  removeItem: (id: string) => void
  updateInstructions: (id: string, instructions: string) => void
  syncCartPrices: (latestItems: MenuItem[]) => void
  clearCart: () => void
}

export const useCartStore = create<CartState>((set, get) => ({
  tableNumber: null,
  lines: loadCart(null),

  initForTable: (tableNumber: string | null) => {
    set({
      tableNumber,
      lines: loadCart(tableNumber),
    })
  },

  addItem: (item: MenuItem) => {
    const { lines, tableNumber } = get()
    if (!tableNumber) {
      throw new Error('Please scan an active table QR code to add items.')
    }
    if (item.isAvailable === false || item.available === false) {
      throw new Error(`"${item.name}" is currently unavailable.`)
    }
    const existing = lines.find(line => line.item.id === item.id)
    const nextLines = existing
      ? lines.map(line =>
          line.item.id === item.id
            ? { ...line, item, quantity: line.quantity + 1 }
            : line
        )
      : [...lines, { item, quantity: 1 }]
    persistCart(tableNumber, nextLines)
    set({ lines: nextLines })
  },

  decrementItem: (id: string) => {
    const { lines, tableNumber } = get()
    const nextLines = lines.flatMap(line => {
      if (line.item.id !== id) return [line]
      return line.quantity <= 1 ? [] : [{ ...line, quantity: line.quantity - 1 }]
    })
    persistCart(tableNumber, nextLines)
    set({ lines: nextLines })
  },

  removeItem: (id: string) => {
    const { lines, tableNumber } = get()
    const nextLines = lines.filter(line => line.item.id !== id)
    persistCart(tableNumber, nextLines)
    set({ lines: nextLines })
  },

  updateInstructions: (id: string, instructions: string) => {
    const { lines, tableNumber } = get()
    const nextLines = lines.map(line =>
      line.item.id === id ? { ...line, instructions } : line
    )
    persistCart(tableNumber, nextLines)
    set({ lines: nextLines })
  },

  syncCartPrices: (latestItems: MenuItem[]) => {
    const { lines, tableNumber } = get()
    const itemMap = new Map(latestItems.map(item => [item.id, item]))
    const nextLines = lines.map(line => {
      const latest = itemMap.get(line.item.id)
      return latest ? { ...line, item: latest } : line
    })
    persistCart(tableNumber, nextLines)
    set({ lines: nextLines })
  },

  clearCart: () => {
    const { tableNumber } = get()
    persistCart(tableNumber, [])
    set({ lines: [] })
  },
}))

export function selectCartCount(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0)
}

export function selectCartSubtotalPaise(lines: CartLine[]): number {
  return lines.reduce(
    (sum, line) => sum + calculateLineTotalPaise(inrToPaise(line.item.price), line.quantity),
    0
  )
}
