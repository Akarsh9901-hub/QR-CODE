import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CartLine, MenuItem } from '../types'

const STORAGE_KEY_PREFIX = 'dhrutis_cart_v1'

function getStorageKey(tableNumber: string | null): string {
  return `${STORAGE_KEY_PREFIX}_${tableNumber || 'walkin'}`
}

function loadInitialCart(storageKey: string, menuItems: MenuItem[]): CartLine[] {
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Array<{ id: string; quantity: number; instructions?: string }>
    if (!Array.isArray(parsed)) return []

    const itemMap = new Map(menuItems.map(item => [item.id, item]))
    return parsed.flatMap(entry => {
      const item = itemMap.get(entry.id)
      if (!item || typeof entry.quantity !== 'number' || entry.quantity <= 0) return []
      return [{
        item,
        quantity: Math.floor(entry.quantity),
        instructions: typeof entry.instructions === 'string' ? entry.instructions : undefined,
      }]
    })
  } catch {
    return []
  }
}

export function useCart(menuItems: MenuItem[], tableNumber: string | null) {
  const storageKey = getStorageKey(tableNumber)
  const [lines, setLines] = useState<CartLine[]>(() => loadInitialCart(storageKey, menuItems))

  useEffect(() => {
    try {
      const serialized = lines.map(line => ({
        id: line.item.id,
        quantity: line.quantity,
        instructions: line.instructions,
      }))
      window.localStorage.setItem(storageKey, JSON.stringify(serialized))
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [lines, storageKey])

  const addItem = useCallback((id: string) => {
    setLines(current => {
      const existing = current.find(line => line.item.id === id)
      if (existing) {
        return current.map(line =>
          line.item.id === id ? { ...line, quantity: line.quantity + 1 } : line
        )
      }
      const item = menuItems.find(entry => entry.id === id)
      return item ? [...current, { item, quantity: 1 }] : current
    })
  }, [menuItems])

  const decrementItem = useCallback((id: string) => {
    setLines(current =>
      current.flatMap(line => {
        if (line.item.id !== id) return [line]
        return line.quantity <= 1 ? [] : [{ ...line, quantity: line.quantity - 1 }]
      })
    )
  }, [])

  const removeItem = useCallback((id: string) => {
    setLines(current => current.filter(line => line.item.id !== id))
  }, [])

  const updateInstructions = useCallback((id: string, instructions: string) => {
    setLines(current =>
      current.map(line =>
        line.item.id === id ? { ...line, instructions } : line
      )
    )
  }, [])

  const clearCart = useCallback(() => {
    setLines([])
  }, [])

  const totalCount = useMemo(
    () => lines.reduce((sum, line) => sum + line.quantity, 0),
    [lines]
  )

  const subtotal = useMemo(
    () => lines.reduce((sum, line) => sum + line.item.price * line.quantity, 0),
    [lines]
  )

  const quantityFor = useCallback(
    (id: string) => lines.find(line => line.item.id === id)?.quantity || 0,
    [lines]
  )

  return {
    lines,
    totalCount,
    subtotal,
    addItem,
    decrementItem,
    removeItem,
    updateInstructions,
    clearCart,
    quantityFor,
  }
}
