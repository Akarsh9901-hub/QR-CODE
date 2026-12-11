import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Reads and normalizes the `?table=` query parameter from the QR code URL.
 * Example: https://restaurant-domain.com/?table=01 -> "01"
 */
export function useTableParam(): string | null {
  const { search } = useLocation()

  return useMemo(() => {
    const params = new URLSearchParams(search)
    const raw = params.get('table')
    if (!raw) return null
    const trimmed = raw.trim()
    return trimmed.length > 0 ? trimmed : null
  }, [search])
}

export function useTableSignatureParam(): string | null {
  const { search } = useLocation()

  return useMemo(() => {
    const params = new URLSearchParams(search)
    const raw = params.get('sig')
    if (!raw) return null
    const trimmed = raw.trim()
    return trimmed.length > 0 ? trimmed : null
  }, [search])
}
