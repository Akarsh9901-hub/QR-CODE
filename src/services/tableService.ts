import type { RestaurantTable } from '../types/ordering'

const TABLES_STORAGE_KEY = 'dhrutis_tables_v1'
const QR_CONFIG_KEY = 'dhrutis_qr_config_v1'

const DEFAULT_TABLE_CODES = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10']

function createInitialTables(): RestaurantTable[] {
  const now = new Date().toISOString()
  return DEFAULT_TABLE_CODES.map(code => ({
    id: `table-${code}`,
    code,
    label: `Table ${code}`,
    capacity: code === '08' || code === '09' ? 2 : code === '06' || code === '07' || code === '10' ? 6 : 4,
    active: true,
    createdAt: now,
    updatedAt: now,
  }))
}

function loadTables(): RestaurantTable[] {
  try {
    const raw = window.localStorage.getItem(TABLES_STORAGE_KEY)
    if (!raw) {
      const initial = createInitialTables()
      saveTables(initial)
      return initial
    }
    const parsed = JSON.parse(raw) as RestaurantTable[]
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : createInitialTables()
  } catch {
    return createInitialTables()
  }
}

function saveTables(tables: RestaurantTable[]): void {
  try {
    window.localStorage.setItem(TABLES_STORAGE_KEY, JSON.stringify(tables))
  } catch {
    throw new Error('Unable to save table configuration to browser localStorage.')
  }
}

function normalizeCode(raw: string): string {
  const trimmed = raw.trim().toUpperCase()
  if (/^\d$/.test(trimmed)) {
    return `0${trimmed}`
  }
  return trimmed
}

export function isLocalOrEmptyBaseUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase()
  if (!trimmed) return true
  return (
    trimmed.includes('localhost') ||
    trimmed.includes('127.0.0.1') ||
    trimmed.includes('0.0.0.0')
  )
}

export const tableService = {
  listTables(): RestaurantTable[] {
    return loadTables().sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }))
  },

  getTableByCode(code: string | null): RestaurantTable | undefined {
    if (!code) return undefined
    const target = code.trim().toUpperCase()
    const normalized = normalizeCode(code)
    return loadTables().find(
      t => t.code.toUpperCase() === target || t.code.toUpperCase() === normalized
    )
  },

  addTable(input: { code: string; capacity: number }): RestaurantTable {
    const code = normalizeCode(input.code)
    if (!code) {
      throw new Error('Table number cannot be empty.')
    }
    if (!/^[A-Z0-9-]+$/.test(code)) {
      throw new Error('Table number can only contain letters, numbers, or hyphens.')
    }
    const capacity = Math.floor(input.capacity)
    if (!Number.isFinite(capacity) || capacity < 1 || capacity > 50) {
      throw new Error('Table capacity must be between 1 and 50.')
    }

    const tables = loadTables()
    if (tables.some(t => t.code.toUpperCase() === code)) {
      throw new Error(`Table ${code} already exists.`)
    }

    const now = new Date().toISOString()
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `table-${code.toLowerCase()}-${Date.now()}`

    const newTable: RestaurantTable = {
      id,
      code,
      label: `Table ${code}`,
      capacity,
      active: true,
      createdAt: now,
      updatedAt: now,
    }

    saveTables([...tables, newTable])
    return newTable
  },

  updateTable(
    id: string,
    updates: { code: string; capacity: number; active: boolean }
  ): RestaurantTable {
    const code = normalizeCode(updates.code)
    if (!code) {
      throw new Error('Table number cannot be empty.')
    }
    if (!/^[A-Z0-9-]+$/.test(code)) {
      throw new Error('Table number can only contain letters, numbers, or hyphens.')
    }
    const capacity = Math.floor(updates.capacity)
    if (!Number.isFinite(capacity) || capacity < 1 || capacity > 50) {
      throw new Error('Table capacity must be between 1 and 50.')
    }

    const tables = loadTables()
    const idx = tables.findIndex(t => t.id === id)
    if (idx === -1) {
      throw new Error('Table not found.')
    }

    if (tables.some(t => t.id !== id && t.code.toUpperCase() === code)) {
      throw new Error(`Table ${code} already exists.`)
    }

    const updated: RestaurantTable = {
      ...tables[idx],
      code,
      label: `Table ${code}`,
      capacity,
      active: Boolean(updates.active),
      updatedAt: new Date().toISOString(),
    }

    tables[idx] = updated
    saveTables(tables)
    return updated
  },

  toggleTableActive(id: string, active: boolean): RestaurantTable {
    const tables = loadTables()
    const idx = tables.findIndex(t => t.id === id)
    if (idx === -1) throw new Error('Table not found.')

    const updated: RestaurantTable = {
      ...tables[idx],
      active: Boolean(active),
      updatedAt: new Date().toISOString(),
    }
    tables[idx] = updated
    saveTables(tables)
    return updated
  },

  getProductionBaseUrl(): string {
    try {
      const saved = window.localStorage.getItem(QR_CONFIG_KEY)
      if (saved && saved.trim()) return saved.trim().replace(/\/+$/, '')
    } catch {
      // Ignore storage errors
    }
    return ''
  },

  setProductionBaseUrl(url: string): string {
    const trimmed = url.trim().replace(/\/+$/, '')
    if (trimmed && !/^https?:\/\/.+/i.test(trimmed)) {
      throw new Error('Base URL must start with https:// or http://')
    }
    try {
      if (trimmed) {
        window.localStorage.setItem(QR_CONFIG_KEY, trimmed)
      } else {
        window.localStorage.removeItem(QR_CONFIG_KEY)
      }
    } catch {
      throw new Error('Unable to save QR base URL to browser localStorage.')
    }
    return trimmed
  },

  buildTableQrUrl(tableCode: string, configuredBaseUrl: string, signature?: string): string {
    const base = configuredBaseUrl.trim().replace(/\/+$/, '')
    const effectiveBase =
      base ||
      (typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://menu.dhrutiscafe.com')
    const sigParam = signature ? `&sig=${encodeURIComponent(signature)}` : ''
    return `${effectiveBase}/?table=${encodeURIComponent(tableCode)}${sigParam}`
  },
}
