import { create } from 'zustand'
import { menuService, type UpdateMenuItemInput } from '../services/menuService'
import type { MenuCategory, MenuItem } from '../types'

export const MENU_SYNC_CHANNEL = 'dhrutis_menu_sync_v1'

function broadcastMenuChange(): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(MENU_SYNC_CHANNEL)
      channel.postMessage({ type: 'menu_updated', timestamp: Date.now() })
      channel.close()
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
}

type MenuState = {
  categories: MenuCategory[]
  items: MenuItem[]
  refreshMenu: () => void
  toggleAvailability: (itemId: string, isAvailable: boolean) => void
  updateItem: (itemId: string, updates: UpdateMenuItemInput) => MenuItem
}

export const useMenuStore = create<MenuState>((set) => ({
  categories: menuService.getCategories(),
  items: menuService.getMenuItems(),

  refreshMenu: () => {
    set({
      categories: menuService.getCategories(),
      items: menuService.getMenuItems(),
    })
  },

  toggleAvailability: (itemId: string, isAvailable: boolean) => {
    const nextItems = menuService.setItemAvailability(itemId, isAvailable)
    set({ items: nextItems })
    broadcastMenuChange()
  },

  updateItem: (itemId: string, updates: UpdateMenuItemInput) => {
    const updated = menuService.updateMenuItem(itemId, updates)
    set({ items: menuService.getMenuItems() })
    broadcastMenuChange()
    return updated
  },
}))
