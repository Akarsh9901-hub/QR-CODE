import { create } from 'zustand'
import type { GuestCheckIn } from '../types/ordering'

const CHECKIN_STORAGE_PREFIX = 'dhrutis_guest_checkin_v1'
const LAST_GUEST_KEY = 'dhrutis_last_guest_v1'
const GUEST_COOKIE_NAME = 'dhrutis_guest_profile'

function getCheckInKey(tableNumber: string | null): string | null {
  if (!tableNumber) return null
  return `${CHECKIN_STORAGE_PREFIX}_${tableNumber}`
}

function readGuestCookie(): { name: string; phone: string } | null {
  try {
    if (typeof document === 'undefined') return null
    const match = document.cookie
      .split('; ')
      .find(row => row.startsWith(`${GUEST_COOKIE_NAME}=`))
    if (!match) return null
    const decoded = decodeURIComponent(match.split('=').slice(1).join('='))
    const parsed = JSON.parse(decoded) as { name?: string; phone?: string }
    if (typeof parsed.name === 'string' && typeof parsed.phone === 'string') {
      return { name: parsed.name, phone: parsed.phone }
    }
    return null
  } catch {
    return null
  }
}

function writeGuestCookie(name: string, phone: string): void {
  try {
    if (typeof document === 'undefined') return
    const payload = encodeURIComponent(JSON.stringify({ name, phone }))
    document.cookie = `${GUEST_COOKIE_NAME}=${payload}; path=/; max-age=2592000; SameSite=Lax`
  } catch {
    // Ignore cookie errors
  }
}

function loadCheckIn(tableNumber: string | null): GuestCheckIn | null {
  if (!tableNumber) return null
  try {
    const key = getCheckInKey(tableNumber)
    if (key) {
      const raw = window.localStorage.getItem(key)
      if (raw) {
        const parsed = JSON.parse(raw) as GuestCheckIn
        if (parsed && typeof parsed.name === 'string' && typeof parsed.phone === 'string') {
          return parsed
        }
      }
    }

    // Fallback to last guest profile in localStorage so returning users don't re-enter details
    const lastRaw = window.localStorage.getItem(LAST_GUEST_KEY)
    if (lastRaw) {
      const last = JSON.parse(lastRaw) as { name?: string; phone?: string }
      if (typeof last.name === 'string' && typeof last.phone === 'string') {
        const restored: GuestCheckIn = {
          tableId: `table-${tableNumber}`,
          tableNumber,
          name: last.name,
          phone: last.phone,
          checkedInAt: new Date().toISOString(),
        }
        persistCheckIn(tableNumber, restored)
        return restored
      }
    }

    // Fallback to 30-day cookie
    const cookieGuest = readGuestCookie()
    if (cookieGuest) {
      const restored: GuestCheckIn = {
        tableId: `table-${tableNumber}`,
        tableNumber,
        name: cookieGuest.name,
        phone: cookieGuest.phone,
        checkedInAt: new Date().toISOString(),
      }
      persistCheckIn(tableNumber, restored)
      return restored
    }

    return null
  } catch {
    return null
  }
}

function persistCheckIn(tableNumber: string | null, checkIn: GuestCheckIn | null): void {
  try {
    const key = getCheckInKey(tableNumber)
    if (key) {
      if (checkIn) {
        window.localStorage.setItem(key, JSON.stringify(checkIn))
      } else {
        window.localStorage.removeItem(key)
      }
    }
    if (checkIn) {
      window.localStorage.setItem(
        LAST_GUEST_KEY,
        JSON.stringify({ name: checkIn.name, phone: checkIn.phone })
      )
      writeGuestCookie(checkIn.name, checkIn.phone)
    }
  } catch {
    // Ignore storage errors
  }
}

type GuestCheckInState = {
  tableNumber: string | null
  checkIn: GuestCheckIn | null
  initForTable: (tableNumber: string | null) => void
  completeCheckIn: (checkIn: GuestCheckIn) => void
  clearCheckIn: () => void
}

export const useGuestCheckInStore = create<GuestCheckInState>((set, get) => ({
  tableNumber: null,
  checkIn: null,

  initForTable: (tableNumber: string | null) => {
    set({
      tableNumber,
      checkIn: loadCheckIn(tableNumber),
    })
  },

  completeCheckIn: (checkIn: GuestCheckIn) => {
    persistCheckIn(checkIn.tableNumber, checkIn)
    set({
      tableNumber: checkIn.tableNumber,
      checkIn,
    })
  },

  clearCheckIn: () => {
    const { tableNumber } = get()
    persistCheckIn(tableNumber, null)
    set({ checkIn: null })
  },
}))
