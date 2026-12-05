import { create } from 'zustand'
import { pushCloudState } from '../lib/cloudSync'
import { tableService } from '../services/tableService'
import type { RestaurantTable } from '../types/ordering'

export const TABLE_SYNC_CHANNEL = 'dhrutis_tables_sync_v1'

function broadcastTableChange(tables?: RestaurantTable[]): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(TABLE_SYNC_CHANNEL)
      channel.postMessage({ type: 'tables_updated', timestamp: Date.now() })
      channel.close()
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
  if (tables) {
    void pushCloudState('tables', tables)
  }
}

type TableState = {
  tables: RestaurantTable[]
  productionBaseUrl: string
  refreshTables: () => void
  hydrateFromCloud: (cloudTables: RestaurantTable[]) => void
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

  hydrateFromCloud: (cloudTables: RestaurantTable[]) => {
    if (!Array.isArray(cloudTables) || cloudTables.length === 0) return
    try {
      window.localStorage.setItem('dhrutis_tables_v1', JSON.stringify(cloudTables))
    } catch {
      // Ignore storage errors
    }
    set({ tables: tableService.listTables() })
  },

  addTable: input => {
    const created = tableService.addTable(input)
    const nextTables = tableService.listTables()
    set({ tables: nextTables })
    broadcastTableChange(nextTables)
    return created
  },

  updateTable: (id, updates) => {
    const updated = tableService.updateTable(id, updates)
    const nextTables = tableService.listTables()
    set({ tables: nextTables })
    broadcastTableChange(nextTables)
    return updated
  },

  toggleTableActive: (id, active) => {
    const updated = tableService.toggleTableActive(id, active)
    const nextTables = tableService.listTables()
    set({ tables: nextTables })
    broadcastTableChange(nextTables)
    return updated
  },

  setProductionBaseUrl: url => {
    const saved = tableService.setProductionBaseUrl(url)
    set({ productionBaseUrl: saved })
    broadcastTableChange()
    return saved
  },
}))
