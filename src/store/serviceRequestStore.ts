import { create } from 'zustand'
import { pushCloudState } from '../lib/cloudSync'
import {
  serviceRequestService,
  type ServiceRequest,
  type ServiceRequestType,
} from '../services/serviceRequestService'

export const SERVICE_REQUEST_SYNC_CHANNEL = 'dhrutis_service_requests_sync_v1'

function broadcastServiceRequests(requests?: ServiceRequest[]): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(SERVICE_REQUEST_SYNC_CHANNEL)
      channel.postMessage({ type: 'service_requests_updated', timestamp: Date.now() })
      channel.close()
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
  if (requests) {
    void pushCloudState('service_requests', requests)
  }
}

type ServiceRequestState = {
  requests: ServiceRequest[]
  refreshRequests: () => void
  hydrateFromCloud: (cloudRequests: ServiceRequest[]) => void
  sendRequest: (input: {
    tableNumber: string
    customerName?: string
    type: ServiceRequestType
  }) => ServiceRequest
  resolveRequest: (requestId: string) => void
}

export const useServiceRequestStore = create<ServiceRequestState>((set) => ({
  requests: serviceRequestService.listRequests(),

  refreshRequests: () => {
    set({ requests: serviceRequestService.listRequests() })
  },

  hydrateFromCloud: (cloudRequests: ServiceRequest[]) => {
    if (!Array.isArray(cloudRequests)) return
    try {
      window.localStorage.setItem('dhrutis_service_requests_v1', JSON.stringify(cloudRequests))
    } catch {
      // Ignore storage errors
    }
    set({ requests: serviceRequestService.listRequests() })
  },

  sendRequest: input => {
    const created = serviceRequestService.createRequest(input)
    const next = serviceRequestService.listRequests()
    set({ requests: next })
    broadcastServiceRequests(next)
    return created
  },

  resolveRequest: requestId => {
    serviceRequestService.resolveRequest(requestId)
    const next = serviceRequestService.listRequests()
    set({ requests: next })
    broadcastServiceRequests(next)
  },
}))
