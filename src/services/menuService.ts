import { categories as defaultCategories, menuItems as defaultMenuItems } from '../data/menu'
import type { MenuCategory, MenuItem } from '../types'

const MENU_OVERRIDES_KEY = 'dhrutis_menu_overrides_v1'
const LEGACY_AVAILABILITY_KEY = 'dhrutis_menu_availability_v1'

export type MenuItemOverride = {
  name?: string
  category?: string
  price?: number
  description?: string
  image?: string
  isVeg?: boolean
  isAvailable?: boolean
  updatedAt: string
}

export type UpdateMenuItemInput = {
  name: string
  category: string
  price: number
  description: string
  image: string
  isVeg: boolean
  isAvailable: boolean
}

export interface MenuRepository {
  getCategories(): MenuCategory[]
  getMenuItems(): MenuItem[]
  setItemAvailability(itemId: string, isAvailable: boolean): MenuItem[]
  updateMenuItem(itemId: string, updates: UpdateMenuItemInput): MenuItem
}

function loadOverrides(): Record<string, MenuItemOverride> {
  const result: Record<string, MenuItemOverride> = {}

  // Migrate any legacy availability-only flags cleanly
  try {
    const legacyRaw = window.localStorage.getItem(LEGACY_AVAILABILITY_KEY)
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw) as Record<string, boolean>
      if (legacyParsed && typeof legacyParsed === 'object') {
        for (const [id, available] of Object.entries(legacyParsed)) {
          result[id] = {
            isAvailable: Boolean(available),
            updatedAt: new Date().toISOString(),
          }
        }
      }
    }
  } catch {
    // Ignore legacy parse errors
  }

  try {
    const raw = window.localStorage.getItem(MENU_OVERRIDES_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, MenuItemOverride>
      if (parsed && typeof parsed === 'object') {
        for (const [id, override] of Object.entries(parsed)) {
          result[id] = { ...result[id], ...override }
        }
      }
    }
  } catch {
    // Ignore storage parse errors
  }

  return result
}

function saveOverrides(overrides: Record<string, MenuItemOverride>): void {
  try {
    window.localStorage.setItem(MENU_OVERRIDES_KEY, JSON.stringify(overrides))
  } catch {
    throw new Error('Unable to save menu changes to browser localStorage.')
  }
}

/**
 * Local menu repository using src/data/menu.ts as the base catalog with item.id as stable key.
 * All edits (name, category, price, description, image, isVeg, isAvailable) persist in localStorage.
 */
export const menuService: MenuRepository = {
  getCategories(): MenuCategory[] {
    return defaultCategories
  },

  getMenuItems(): MenuItem[] {
    const overrides = loadOverrides()
    return defaultMenuItems.map(base => {
      const patch = overrides[base.id]
      const isAvailable =
        patch?.isAvailable !== undefined
          ? patch.isAvailable
          : base.isAvailable ?? base.available ?? true

      return {
        ...base,
        name: patch?.name ?? base.name,
        category: patch?.category ?? base.category,
        price: patch?.price ?? base.price,
        description: patch?.description !== undefined ? patch.description : base.description,
        image: patch?.image !== undefined ? patch.image : base.image,
        isVeg: patch?.isVeg !== undefined ? patch.isVeg : base.isVeg,
        isAvailable,
        available: isAvailable,
        updatedAt: patch?.updatedAt ?? base.updatedAt,
      }
    })
  },

  setItemAvailability(itemId: string, isAvailable: boolean): MenuItem[] {
    const exists = defaultMenuItems.some(i => i.id === itemId)
    if (!exists) throw new Error('Menu item not found.')

    const overrides = loadOverrides()
    overrides[itemId] = {
      ...overrides[itemId],
      isAvailable: Boolean(isAvailable),
      updatedAt: new Date().toISOString(),
    }
    saveOverrides(overrides)
    return this.getMenuItems()
  },

  updateMenuItem(itemId: string, updates: UpdateMenuItemInput): MenuItem {
    const exists = defaultMenuItems.some(i => i.id === itemId)
    if (!exists) throw new Error('Menu item not found.')

    const trimmedName = updates.name.trim()
    if (!trimmedName) {
      throw new Error('Dish name cannot be empty.')
    }

    if (!Number.isFinite(updates.price) || updates.price < 0) {
      throw new Error('Price must be a valid non-negative number.')
    }

    const validCategory = defaultCategories.some(
      c => c.id === updates.category && c.id !== 'all'
    )
    if (!validCategory) {
      throw new Error('Please select a valid category.')
    }

    const overrides = loadOverrides()
    overrides[itemId] = {
      ...overrides[itemId],
      name: trimmedName,
      category: updates.category,
      price: Math.round(updates.price),
      description: updates.description.trim(),
      image: updates.image.trim(),
      isVeg: Boolean(updates.isVeg),
      isAvailable: Boolean(updates.isAvailable),
      updatedAt: new Date().toISOString(),
    }
    saveOverrides(overrides)

    const updated = this.getMenuItems().find(i => i.id === itemId)
    if (!updated) throw new Error('Failed to load updated menu item.')
    return updated
  },
}
