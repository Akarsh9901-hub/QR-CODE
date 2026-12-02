import { create } from 'zustand'
import { tableService } from '../services/tableService'
import type { RestaurantTable } from '../types/ordering'

export const TABLE_SYNC_CHANNEL = 'dhrutis_tables_sync_v1'

function broadcastTableChange(): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(TABLE_SYNC_CHANNEL)
      channel.postMessage({ type: 'tables_updated', timestamp: Date.now() })
      channel.close()
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
}

type TableState = {
  tables: RestaurantTable[]
  productionBaseUrl: string
  refreshTables: () => void
  addTable: (input: { code: string; capacity: number }) => RestaurantTable
  updateTable: (
    id: string,
    updates: { code: string; capacity: number; active: boolean }
  ) => RestaurantTable
  toggleTableActive: (id: string, active: boolean) => RestaurantTable
  setProductionBaseUrl: (url: string) => string
}

export const useTableStore = create<TableState>((set) => ({
  tables: tableService.listTables(),
  productionBaseUrl: tableService.getProductionBaseUrl(),

  refreshTables: () => {
    set({
      tables: tableService.listTables(),
      productionBaseUrl: tableService.getProductionBaseUrl(),
    })
  },

  addTable: input => {
    const created = tableService.addTable(input)
    set({ tables: tableService.listTables() })
    broadcastTableChange()
    return created
  },

  updateTable: (id, updates) => {
    const updated = tableService.updateTable(id, updates)
    set({ tables: tableService.listTables() })
    broadcastTableChange()
    return updated
  },

  toggleTableActive: (id, active) => {
    const updated = tableService.toggleTableActive(id, active)
    set({ tables: tableService.listTables() })
    broadcastTableChange()
    return updated
  },

  setProductionBaseUrl: url => {
    const saved = tableService.setProductionBaseUrl(url)
    set({ productionBaseUrl: saved })
    broadcastTableChange()
    return saved
  },
}))
