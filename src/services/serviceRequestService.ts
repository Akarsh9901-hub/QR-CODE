export type ServiceRequestType = 'waiter' | 'water' | 'bill'

export type ServiceRequest = {
  id: string
  tableNumber: string
  customerName?: string
  type: ServiceRequestType
  status: 'open' | 'resolved'
  createdAt: string
  resolvedAt?: string
}

const SERVICE_REQUESTS_KEY = 'dhrutis_service_requests_v1'

function loadRequests(): ServiceRequest[] {
  try {
    const raw = window.localStorage.getItem(SERVICE_REQUESTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ServiceRequest[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveRequests(requests: ServiceRequest[]): void {
  try {
    window.localStorage.setItem(SERVICE_REQUESTS_KEY, JSON.stringify(requests))
  } catch {
    // Ignore storage errors
  }
}

export const serviceRequestService = {
  listRequests(): ServiceRequest[] {
    return loadRequests().sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  },

  createRequest(input: {
    tableNumber: string
    customerName?: string
    type: ServiceRequestType
  }): ServiceRequest {
    const list = loadRequests()
    // Prevent duplicate spam of the exact same open request type at the same table within 30s
    const recentSame = list.find(
      r =>
        r.tableNumber === input.tableNumber &&
        r.type === input.type &&
        r.status === 'open' &&
        Date.now() - new Date(r.createdAt).getTime() < 30_000
    )
    if (recentSame) {
      return recentSame
    }

    const req: ServiceRequest = {
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `req-${Date.now()}`,
      tableNumber: input.tableNumber,
      customerName: input.customerName?.trim() || undefined,
      type: input.type,
      status: 'open',
      createdAt: new Date().toISOString(),
    }

    const next = [req, ...list].slice(0, 60)
    saveRequests(next)
    return req
  },

  resolveRequest(requestId: string): ServiceRequest[] {
    const next = loadRequests().map(r =>
      r.id === requestId
        ? { ...r, status: 'resolved' as const, resolvedAt: new Date().toISOString() }
        : r
    )
    saveRequests(next)
    return next
  },
}
