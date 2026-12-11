import { create } from 'zustand'
import { pushCloudState } from '../lib/cloudSync'
import { settingsService, type RestaurantPaymentSettings } from '../services/settingsService'

export const SETTINGS_SYNC_CHANNEL = 'dhrutis_settings_sync_v1'

function broadcastSettingsChange(settings?: RestaurantPaymentSettings): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(SETTINGS_SYNC_CHANNEL)
      channel.postMessage({ type: 'settings_updated', timestamp: Date.now() })
      channel.close()
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
  if (settings) {
    void pushCloudState('settings', settings)
  }
}

type SettingsState = {
  settings: RestaurantPaymentSettings
  refreshSettings: () => void
  hydrateFromCloud: (cloudSettings: RestaurantPaymentSettings) => void
  saveSettings: (input: {
    upiId: string
    upiPayeeName: string
    whatsappNumber: string
    autoApproveOrders?: boolean
    gstEnabled?: boolean
    gstRatePercent?: number
    requireSignedQr?: boolean
    includeAmountInUpiQr?: boolean
  }) => RestaurantPaymentSettings
}

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: settingsService.getSettings(),

  refreshSettings: () => {
    set({ settings: settingsService.getSettings() })
  },

  hydrateFromCloud: (cloudSettings: RestaurantPaymentSettings) => {
    if (!cloudSettings || typeof cloudSettings.upiId !== 'string') return
    try {
      window.localStorage.setItem('dhrutis_restaurant_settings_v1', JSON.stringify(cloudSettings))
    } catch {
      // Ignore storage errors
    }
    set({ settings: settingsService.getSettings() })
  },

  saveSettings: input => {
    const saved = settingsService.saveSettings(input)
    set({ settings: saved })
    broadcastSettingsChange(saved)
    return saved
  },
}))
