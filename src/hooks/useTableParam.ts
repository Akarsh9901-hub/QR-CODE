import { useMemo } from 'react'

/**
 * Reads and normalizes the `?table=` query parameter from the QR code URL.
 * Example: https://restaurant-domain.com/?table=01 -> "01"
 */
export function useTableParam(): string | null {
  return useMemo(() => {
    const params = new URLSearchParams(window.location.search)
    const raw = params.get('table')
    if (!raw) return null
    const trimmed = raw.trim()
    return trimmed.length > 0 ? trimmed : null
  }, [])
}
