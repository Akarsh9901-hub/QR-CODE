import { create } from 'zustand'
import type { GuestCheckIn } from '../types/ordering'

const CHECKIN_STORAGE_PREFIX = 'dhrutis_guest_checkin_v1'

function getCheckInKey(tableNumber: string | null): string | null {
  if (!tableNumber) return null
  return `${CHECKIN_STORAGE_PREFIX}_${tableNumber}`
}

function loadCheckIn(tableNumber: string | null): GuestCheckIn | null {
  try {
    const key = getCheckInKey(tableNumber)
    if (!key) return null
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as GuestCheckIn
    if (
      !parsed ||
      typeof parsed.name !== 'string' ||
      typeof parsed.phone !== 'string' ||
      !parsed.location ||
      typeof parsed.location.lat !== 'number' ||
      typeof parsed.location.lng !== 'number'
    ) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function persistCheckIn(tableNumber: string | null, checkIn: GuestCheckIn | null): void {
  try {
    const key = getCheckInKey(tableNumber)
    if (!key) return
    if (checkIn) {
      window.localStorage.setItem(key, JSON.stringify(checkIn))
    } else {
      window.localStorage.removeItem(key)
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
